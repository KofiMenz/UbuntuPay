import type { Message, Prisma, Transaction, User } from '@prisma/client';
import { config, isPaymentSimulation, simulationsAllowed } from '../config';
import { ApiError } from '../lib/errors';
import { computeQuote, isGiftAmountValid } from '../lib/money';
import { notifyUser } from '../lib/notify';
import { initializePaystackTransaction, verifyPaystackTransaction } from '../lib/paystack';
import { prisma } from '../lib/prisma';
import { feeRates, getSettings } from '../lib/settings';
import { hashToken, makeReference, makeSimulationToken } from '../lib/tokens';
import { deliverMessage } from './delivery';

export type InitializePaymentInput = {
  messageId: string;
  amountPesewas: number;
  network: 'MTN' | 'TELECEL' | 'AT';
  phone: string;
  email?: string;
};

export type PaymentBundle = {
  payment: {
    reference: string;
    authorizationUrl: string | null;
    accessCode: string | null;
    simulated: boolean;
    mode: 'simulation' | 'live';
    simulationToken?: string;
  };
  quote: ReturnType<typeof computeQuote>;
  message: { id: string; reference: string; status: string };
};

function now(): Date {
  return new Date();
}

async function createTransactionWithReference(data: Omit<Prisma.TransactionUncheckedCreateInput, 'reference'>): Promise<Transaction> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const reference = makeReference('UBP-PAY');
    try {
      return await prisma.transaction.create({ data: { ...data, reference } });
    } catch (error) {
      if ((error as { code?: string }).code !== 'P2002') throw error;
    }
  }
  throw new ApiError(500, 'REFERENCE_ERROR', 'We could not allocate a payment reference. Please try again.');
}

export async function initializePayment(user: User, input: InitializePaymentInput): Promise<PaymentBundle> {
  if (isPaymentSimulation && !config.allowSimulatedPayments) {
    throw new ApiError(503, 'PAYMENTS_UNAVAILABLE', 'Payments are not configured on this server yet.');
  }

  const [settings, message] = await Promise.all([
    getSettings(),
    prisma.message.findFirst({ where: { id: input.messageId, userId: user.id } }),
  ]);
  if (!message) throw ApiError.notFound('That message could not be found.');
  if (message.status === 'REFUNDED') throw ApiError.conflict('This message was refunded.');
  if (message.paidAt || ['PAYMENT_CONFIRMED', 'PROCESSING', 'SENT', 'DELIVERED'].includes(message.status)) {
    throw ApiError.conflict('This message is already paid for.');
  }
  if (!['DRAFT', 'AWAITING_PAYMENT', 'FAILED'].includes(message.status)) {
    throw ApiError.conflict('This message cannot be paid for in its current state.');
  }

  const fees = feeRates(settings);
  if (!isGiftAmountValid(input.amountPesewas, fees)) {
    throw ApiError.validation(
      `Choose a gift between GHS ${fees.minGiftPesewas / 100} and GHS ${fees.maxGiftPesewas / 100}.`,
      { minGiftPesewas: fees.minGiftPesewas, maxGiftPesewas: fees.maxGiftPesewas },
    );
  }
  if (message.status === 'AWAITING_PAYMENT' && message.giftAmountPesewas !== input.amountPesewas) {
    throw ApiError.conflict('The amount has changed. Start a new payment for the updated gift amount.', {
      code: 'AMOUNT_CHANGED',
      expectedAmountPesewas: message.giftAmountPesewas,
    });
  }

  const quote = computeQuote(input.amountPesewas, fees);
  const simulated = isPaymentSimulation;
  const simulationToken = simulated ? makeSimulationToken() : undefined;
  const email = input.email ?? user.email;

  await prisma.$transaction([
    prisma.transaction.updateMany({
      where: { messageId: message.id, status: { in: ['INITIALIZED', 'PENDING'] } },
      data: { status: 'FAILED', failureReason: 'Superseded by a newer payment attempt.' },
    }),
    prisma.message.update({
      where: { id: message.id },
      data: {
        status: 'AWAITING_PAYMENT',
        failureReason: null,
        isSimulated: simulated,
        ...(message.status !== 'AWAITING_PAYMENT' ? { giftAmountPesewas: input.amountPesewas } : {}),
      },
    }),
  ]);

  let transaction = await createTransactionWithReference({
    userId: user.id,
    messageId: message.id,
    status: 'INITIALIZED',
    giftAmountPesewas: quote.giftAmountPesewas,
    commissionPesewas: quote.commissionPesewas,
    processingFeePesewas: quote.processingFeePesewas,
    totalChargedPesewas: quote.totalChargedPesewas,
    netAmountPesewas: quote.netAmountPesewas,
    commissionBps: fees.commissionBps,
    processingBps: fees.processingBps,
    currency: 'GHS',
    network: input.network,
    phone: input.phone,
    email,
    provider: 'paystack',
    isSimulated: simulated,
    simulationTokenHash: simulationToken ? hashToken(simulationToken) : null,
  });

  if (simulated) {
    return {
      payment: {
        reference: transaction.reference,
        authorizationUrl: null,
        accessCode: null,
        simulated: true,
        mode: 'simulation',
        simulationToken,
      },
      quote,
      message: { id: message.id, reference: message.reference, status: 'AWAITING_PAYMENT' },
    };
  }

  try {
    const initialized = await initializePaystackTransaction({
      email,
      amountPesewas: quote.totalChargedPesewas,
      reference: transaction.reference,
      phone: input.phone,
      metadata: {
        messageId: message.id,
        messageReference: message.reference,
        internalReference: transaction.reference,
        network: input.network,
        phone: input.phone,
      },
    });
    transaction = await prisma.transaction.update({
      where: { id: transaction.id },
      data: {
        status: 'PENDING',
        providerReference: initialized.reference,
        accessCode: initialized.access_code,
        authorizationUrl: initialized.authorization_url,
      },
    });
    return {
      payment: {
        reference: transaction.reference,
        authorizationUrl: transaction.authorizationUrl,
        accessCode: transaction.accessCode,
        simulated: false,
        mode: 'live',
      },
      quote,
      message: { id: message.id, reference: message.reference, status: 'AWAITING_PAYMENT' },
    };
  } catch (error) {
    await prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'FAILED', failureReason: 'The payment provider could not initialize this attempt.' },
    });
    throw error;
  }
}

export async function fulfillPayment(input: {
  transactionId: string;
  simulated: boolean;
  providerReference?: string;
  providerPayload?: Prisma.InputJsonValue;
}): Promise<Transaction> {
  const transaction = await prisma.transaction.findUnique({
    where: { id: input.transactionId },
    include: { message: true, user: true },
  });
  if (!transaction) throw ApiError.notFound('Payment not found.');
  if (transaction.status === 'SUCCESS' || transaction.status === 'REFUNDED' || transaction.status === 'PARTIALLY_REFUNDED') {
    return transaction;
  }
  if (transaction.isSimulated !== input.simulated) {
    throw ApiError.conflict('Payment mode mismatch. This attempt cannot be confirmed this way.');
  }

  const paidAt = now();
  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.transaction.update({
      where: { id: transaction.id },
      data: {
        status: 'SUCCESS',
        paidAt,
        providerReference: input.providerReference ?? transaction.providerReference,
        ...(input.providerPayload !== undefined ? { providerPayload: input.providerPayload } : {}),
      },
    });
    await tx.message.update({
      where: { id: transaction.messageId },
      data: {
        status: 'PAYMENT_CONFIRMED',
        deliveryStatus: 'PAYMENT_CONFIRMED',
        paidAt,
        isSimulated: transaction.isSimulated,
        failureReason: null,
      },
    });
    await tx.deliveryEvent.create({
      data: {
        messageId: transaction.messageId,
        status: 'PAYMENT_CONFIRMED',
        note: transaction.isSimulated
          ? 'SIMULATED PAYMENT confirmed by the local payment simulator.'
          : 'Payment verified server-side with Paystack.',
        source: transaction.isSimulated ? 'SIMULATION' : 'PAYSTACK',
        metadata: { transactionId: transaction.id, reference: transaction.reference },
      },
    });
    return next;
  });

  await notifyUser({
    userId: transaction.userId,
    type: 'payment',
    title: transaction.isSimulated ? 'Simulated payment confirmed' : 'Payment confirmed',
    body: transaction.isSimulated
      ? `SIMULATED PAYMENT of GHS ${(transaction.totalChargedPesewas / 100).toFixed(2)} confirmed. No real money moved. Preparing your message.`
      : `Your payment of GHS ${(transaction.totalChargedPesewas / 100).toFixed(2)} is confirmed. We are preparing your message.`,
    messageId: transaction.messageId,
    transactionId: transaction.id,
  });

  if (transaction.isSimulated) {
    await deliverMessage(transaction.messageId).catch((error) => {
      console.error('[delivery] simulated delivery failed', error);
    });
  } else {
    void deliverMessage(transaction.messageId).catch((error) => {
      console.error('[delivery] background delivery failed', error);
    });
  }

  return updated;
}

export async function markPaymentFailed(transactionId: string, reason: string): Promise<void> {
  const transaction = await prisma.transaction.findUnique({ where: { id: transactionId }, include: { message: true } });
  if (!transaction) return;
  if (['SUCCESS', 'REFUNDED', 'PARTIALLY_REFUNDED'].includes(transaction.status)) return;
  const safeReason = reason.trim().slice(0, 250) || 'The payment was not completed.';
  await prisma.$transaction([
    prisma.transaction.update({
      where: { id: transaction.id },
      data: { status: 'FAILED', failureReason: safeReason },
    }),
    prisma.message.update({
      where: { id: transaction.messageId },
      data: {
        status: 'FAILED',
        deliveryStatus: 'FAILED',
        failureReason: transaction.isSimulated
          ? 'SIMULATED PAYMENT was declined. No real money moved and no message was sent.'
          : 'The mobile money payment was not completed. No message was sent.',
      },
    }),
    prisma.deliveryEvent.create({
      data: {
        messageId: transaction.messageId,
        status: 'FAILED',
        note: transaction.isSimulated ? `SIMULATED PAYMENT declined: ${safeReason}` : `Payment failed: ${safeReason}`,
        source: transaction.isSimulated ? 'SIMULATION' : 'PAYSTACK',
        metadata: { transactionId: transaction.id, reference: transaction.reference },
      },
    }),
  ]);
  await notifyUser({
    userId: transaction.userId,
    type: 'payment',
    title: transaction.isSimulated ? 'Simulated payment declined' : 'Payment not completed',
    body: transaction.isSimulated
      ? 'The simulated mobile money payment was declined. No real money moved and no message was sent.'
      : 'Your mobile money payment was not completed. No fee was charged and no message was sent.',
    messageId: transaction.messageId,
    transactionId: transaction.id,
  });
}

export async function verifyAndRefreshPayment(transaction: Transaction): Promise<Transaction> {
  if (transaction.isSimulated) return transaction;
  if (['SUCCESS', 'REFUNDED', 'PARTIALLY_REFUNDED', 'FAILED'].includes(transaction.status)) return transaction;

  const verified = await verifyPaystackTransaction(transaction.reference);
  if (verified.status === 'success') {
    if (verified.amount !== transaction.totalChargedPesewas || verified.currency !== 'GHS') {
      await markPaymentFailed(
        transaction.id,
        `Provider amount or currency mismatch (expected ${transaction.totalChargedPesewas} GHS pesewas).`,
      );
      throw ApiError.conflict('This payment amount could not be verified. Support has been notified.', {
        code: 'PAYMENT_MISMATCH',
      });
    }
    return fulfillPayment({
      transactionId: transaction.id,
      simulated: false,
      providerReference: verified.reference,
      providerPayload: {
        reference: verified.reference,
        amount: verified.amount,
        currency: verified.currency,
        channel: verified.channel,
        verifiedAt: new Date().toISOString(),
      },
    });
  }

  if (verified.status === 'failed' || verified.status === 'abandoned') {
    await markPaymentFailed(transaction.id, verified.gateway_response ?? `Paystack reported ${verified.status}.`);
    const refreshed = await prisma.transaction.findUnique({ where: { id: transaction.id } });
    return refreshed ?? transaction;
  }

  const pending = await prisma.transaction.update({
    where: { id: transaction.id },
    data: { status: 'PENDING' },
  });
  return pending;
}

export async function simulatePayment(input: {
  userId: string;
  reference: string;
  outcome: 'success' | 'failure';
  reason?: string;
  deliveryStatus?: 'SENT' | 'DELIVERED';
}): Promise<{ transaction: Transaction; message: Message }> {
  if (!simulationsAllowed) {
    throw new ApiError(403, 'SIMULATION_DISABLED', 'Payment simulation is disabled on this server.');
  }
  const transaction = await prisma.transaction.findFirst({
    where: { reference: input.reference, userId: input.userId },
    include: { message: true },
  });
  if (!transaction) throw ApiError.notFound('Payment not found.');
  if (!transaction.isSimulated) throw ApiError.conflict('This is a real payment and cannot be simulated.');

  if (input.outcome === 'failure') {
    await markPaymentFailed(transaction.id, input.reason ?? 'Simulated mobile money decline.');
  } else if (transaction.status !== 'SUCCESS' && transaction.status !== 'REFUNDED') {
    await fulfillPayment({ transactionId: transaction.id, simulated: true });
    if (input.deliveryStatus === 'DELIVERED') {
      const { simulateDeliveryReceipt } = await import('./delivery');
      await simulateDeliveryReceipt(transaction.messageId);
    }
  }

  const [refreshedTransaction, refreshedMessage] = await Promise.all([
    prisma.transaction.findUniqueOrThrow({ where: { id: transaction.id } }),
    prisma.message.findUniqueOrThrow({ where: { id: transaction.messageId } }),
  ]);
  if (input.deliveryStatus === 'DELIVERED' && refreshedMessage.isSimulated) {
    const { simulateDeliveryReceipt } = await import('./delivery');
    await simulateDeliveryReceipt(transaction.messageId);
  }
  const finalMessage = await prisma.message.findUniqueOrThrow({ where: { id: transaction.messageId } });
  return { transaction: refreshedTransaction, message: finalMessage };
}

export async function handlePaystackChargeSuccess(reference: string, webhookPayload: unknown): Promise<void> {
  const transaction = await prisma.transaction.findUnique({ where: { reference } });
  if (!transaction) {
    console.warn('[paystack] webhook referenced an unknown transaction', { reference });
    return;
  }
  if (transaction.isSimulated) {
    console.warn('[paystack] refusing to settle a simulated transaction from a live webhook', { reference });
    return;
  }
  const verified = await verifyPaystackTransaction(reference);
  if (verified.status !== 'success') {
    console.warn('[paystack] webhook was not backed by a successful verification', { reference, status: verified.status });
    return;
  }
  if (verified.amount !== transaction.totalChargedPesewas || verified.currency !== 'GHS') {
    await markPaymentFailed(transaction.id, 'Provider amount did not match the server-computed total.');
    return;
  }
  await fulfillPayment({
    transactionId: transaction.id,
    simulated: false,
    providerReference: verified.reference,
    providerPayload: {
      webhook: webhookPayload as Prisma.InputJsonValue,
      verification: {
        reference: verified.reference,
        amount: verified.amount,
        currency: verified.currency,
        status: verified.status,
      },
    },
  });
}

export async function handlePaystackChargeFailed(reference: string, reason?: string): Promise<void> {
  const transaction = await prisma.transaction.findUnique({ where: { reference } });
  if (!transaction || transaction.isSimulated) return;
  await markPaymentFailed(transaction.id, reason ?? 'Paystack reported that the charge failed.');
}
