import type { DeliveryEvent, Message } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { ApiError } from '../lib/errors';
import { notifyUser } from '../lib/notify';
import { makeReference } from '../lib/tokens';
import { buildDeliverySms, sendDeliverySms } from '../lib/sms';
import { config } from '../config';

type DeliverySource = 'SYSTEM' | 'PAYSTACK' | 'SMS' | 'ADMIN' | 'SIMULATION';

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

export function renderMessageBody(body: string, input: { recipientName: string; senderName: string; years?: number }): string {
  const recipient = firstName(input.recipientName);
  const sender = firstName(input.senderName);
  return body
    .replace(/\[Recipient[’']s name\]/gi, recipient)
    .replace(/\{name\}/gi, recipient)
    .replace(/\{sender\}/gi, sender)
    .replace(/\{years\}/gi, input.years ? String(input.years) : 'many');
}

async function recordEvent(messageId: string, status: DeliveryEvent['status'], note: string, source: DeliverySource, metadata?: Record<string, unknown>) {
  await prisma.deliveryEvent.create({
    data: { messageId, status, note, source, metadata: metadata as never },
  });
}

async function transition(
  message: Message,
  input: {
    status: Message['status'];
    deliveryStatus: Message['deliveryStatus'];
    note: string;
    source: DeliverySource;
    fields?: Record<string, unknown>;
  },
): Promise<Message> {
  if (message.status === 'REFUNDED') return message;
  if (message.status === 'DELIVERED' && input.status !== 'DELIVERED') return message;
  if (message.status === input.status && message.deliveryStatus === input.deliveryStatus) return message;

  const updated = await prisma.message.update({
    where: { id: message.id },
    data: {
      status: input.status,
      deliveryStatus: input.deliveryStatus,
      ...(input.fields ?? {}),
    },
  });
  await recordEvent(message.id, input.deliveryStatus, input.note, input.source, {
    simulated: message.isSimulated,
  });
  return updated;
}

async function ensureDeliveryReference(message: Message): Promise<string> {
  if (message.deliveryReference) return message.deliveryReference;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = makeReference('UBP-DLV');
    try {
      const updated = await prisma.message.update({
        where: { id: message.id },
        data: { deliveryReference: reference },
      });
      return updated.deliveryReference ?? reference;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== 'P2002') throw error;
    }
  }
  throw new ApiError(500, 'DELIVERY_REFERENCE_ERROR', 'Could not create a delivery reference.');
}

export async function deliverMessage(messageId: string): Promise<{ status: Message['status']; simulated: boolean }> {
  const message = await prisma.message.findUnique({ where: { id: messageId }, include: { user: true } });
  if (!message) throw ApiError.notFound('That message could not be found.');
  if (!message.paidAt) throw ApiError.conflict('This message has not been paid for yet.', { code: 'MESSAGE_NOT_PAID' });
  if (message.status === 'REFUNDED') throw ApiError.conflict('This message was refunded and cannot be delivered.');
  if (message.status === 'DELIVERED') return { status: 'DELIVERED', simulated: message.isSimulated };

  const deliveryReference = await ensureDeliveryReference(message);
  const rendered = renderMessageBody(message.body, {
    recipientName: message.recipientFullName,
    senderName: message.user.fullName,
  });

  let current = await prisma.message.update({
    where: { id: message.id },
    data: { renderedBody: rendered, deliveryReference },
  });

  current = await transition(current, {
    status: 'PROCESSING',
    deliveryStatus: 'PROCESSING',
    note: 'Message page prepared and SMS notification queued.',
    source: 'SYSTEM',
  });

  const text = buildDeliverySms({
    senderName: firstName(message.user.fullName),
    recipientName: message.recipientFullName,
    giftAmountPesewas: message.giftAmountPesewas,
    deliveryReference,
    subject: message.subject,
    isSimulated: message.isSimulated,
  });

  try {
    const result = await sendDeliverySms({ to: message.recipientPhone, text });
    const simulated = result.simulated;
    current = await prisma.message.update({
      where: { id: message.id },
      data: { providerMessageId: result.providerMessageId },
    });
    current = await transition(current, {
      status: 'SENT',
      deliveryStatus: 'SENT',
      note: simulated
        ? 'SIMULATED DELIVERY: SMS accepted by the local simulator. No real SMS was sent.'
        : 'SMS notification accepted by the delivery provider.',
      source: simulated ? 'SIMULATION' : 'SMS',
      fields: { sentAt: new Date(), failureReason: null },
    });
    await notifyUser({
      userId: message.userId,
      type: 'delivery',
      title: simulated ? 'Simulated message sent' : 'Message sent',
      body: simulated
        ? `Your message to ${firstName(message.recipientFullName)} was handed to the SMS simulator. Delivery is not confirmed yet.`
        : `Your message to ${firstName(message.recipientFullName)} has been sent. We will confirm when it is delivered.`,
      messageId: message.id,
    });
    return { status: current.status, simulated };
  } catch (error) {
    const reason = error instanceof Error && !config.isProduction ? error.message : 'The SMS provider could not accept the notification.';
    console.warn('[delivery] SMS send failed', { messageId: message.id, reason });
    await transition(current, {
      status: 'FAILED',
      deliveryStatus: 'FAILED',
      note: `Delivery failed: ${reason}`,
      source: 'SYSTEM',
      fields: { failureReason: reason },
    });
    await notifyUser({
      userId: message.userId,
      type: 'delivery',
      title: 'Delivery needs attention',
      body: 'We could not hand your message to the SMS provider. Support can retry it safely.',
      messageId: message.id,
    });
    return { status: 'FAILED', simulated: message.isSimulated };
  }
}

export async function recordSmsReceipt(input: {
  deliveryReference: string;
  status: string;
  providerMessageId?: string;
  note?: string;
  simulated?: boolean;
}): Promise<{ updated: boolean; status?: string }> {
  const message = await prisma.message.findUnique({ where: { deliveryReference: input.deliveryReference } });
  if (!message) return { updated: false };
  if (message.status === 'REFUNDED' || !message.paidAt) return { updated: false };

  const receiptStatus = input.status.toLowerCase();
  if (receiptStatus === 'delivered' || receiptStatus === 'delivery') {
    if (message.status === 'DELIVERED') return { updated: false, status: 'DELIVERED' };
    if (!['SENT', 'PROCESSING'].includes(message.status)) return { updated: false, status: message.status };
    const updated = await transition(message, {
      status: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      note: input.simulated
        ? 'SIMULATED DELIVERY RECEIPT recorded from the local simulator.'
        : input.note?.trim() || 'Delivery receipt received from the SMS provider.',
      source: input.simulated ? 'SIMULATION' : 'SMS',
      fields: {
        deliveredAt: new Date(),
        ...(input.providerMessageId ? { providerMessageId: input.providerMessageId } : {}),
      },
    });
    if (updated.status === 'DELIVERED') {
      await notifyUser({
        userId: message.userId,
        type: 'delivery',
        title: updated.isSimulated ? 'Simulated delivery confirmed' : 'Message delivered',
        body: updated.isSimulated
          ? `${firstName(message.recipientFullName)} received your message in the simulator. This is not a real delivery.`
          : `${firstName(message.recipientFullName)} received your message.`,
        messageId: message.id,
      });
      return { updated: true, status: 'DELIVERED' };
    }
    return { updated: false };
  }

  if (receiptStatus === 'failed' || receiptStatus === 'undeliverable') {
    if (message.status === 'DELIVERED') return { updated: false, status: 'DELIVERED' };
    const reason = input.note?.trim() || 'The SMS provider could not deliver the notification.';
    await transition(message, {
      status: 'FAILED',
      deliveryStatus: 'FAILED',
      note: `Delivery failed: ${reason}`,
      source: input.simulated ? 'SIMULATION' : 'SMS',
      fields: { failureReason: reason },
    });
    await notifyUser({
      userId: message.userId,
      type: 'delivery',
      title: 'Delivery failed',
      body: 'The SMS provider could not deliver your message notification. Support can retry it.',
      messageId: message.id,
    });
    return { updated: true, status: 'FAILED' };
  }

  return { updated: false, status: message.status };
}

export async function simulateDeliveryReceipt(messageId: string): Promise<void> {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) throw ApiError.notFound('Message not found.');
  if (!message.isSimulated) throw ApiError.conflict('Only simulated messages can receive simulated delivery receipts.');
  if (!message.deliveryReference) throw ApiError.conflict('This message has no delivery reference yet.');
  await recordSmsReceipt({
    deliveryReference: message.deliveryReference,
    status: 'delivered',
    note: 'SIMULATED DELIVERY RECEIPT recorded from the local simulator.',
    simulated: true,
  });
}

export async function retryDelivery(messageId: string): Promise<{ status: string }> {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) throw ApiError.notFound('Message not found.');
  if (!message.paidAt) throw ApiError.conflict('This message has not been paid for yet.');
  if (message.status === 'DELIVERED') throw ApiError.conflict('This message has already been delivered.');
  if (message.status === 'REFUNDED') throw ApiError.conflict('This message was refunded.');
  await prisma.message.update({
    where: { id: messageId },
    data: { status: 'PROCESSING', deliveryStatus: 'PROCESSING', failureReason: null },
  });
  await recordEvent(messageId, 'PROCESSING', 'Delivery retry requested.', 'SYSTEM', { simulated: message.isSimulated });
  await deliverMessage(messageId);
  const refreshed = await prisma.message.findUnique({ where: { id: messageId }, select: { status: true } });
  return { status: refreshed?.status ?? 'PROCESSING' };
}

export async function markDeliveredByAdmin(messageId: string, proofNote: string): Promise<Message> {
  const message = await prisma.message.findUnique({ where: { id: messageId } });
  if (!message) throw ApiError.notFound('Message not found.');
  if (!message.paidAt) throw ApiError.conflict('Delivery cannot be confirmed before payment.');
  if (message.status === 'REFUNDED') throw ApiError.conflict('This message was refunded.');
  const updated = await transition(message, {
    status: 'DELIVERED',
    deliveryStatus: 'DELIVERED',
    note: `Delivery confirmed by support: ${proofNote}`,
    source: 'ADMIN',
    fields: { deliveredAt: new Date(), failureReason: null },
  });
  await notifyUser({
    userId: message.userId,
    type: 'delivery',
    title: message.isSimulated ? 'Simulated delivery confirmed' : 'Message delivered',
    body: `${firstName(message.recipientFullName)} received your message. Delivery was confirmed by support.`,
    messageId: message.id,
  });
  return updated;
}
