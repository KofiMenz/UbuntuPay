import { config } from '../config';
import { makeReference } from './tokens';

export type SmsResult = {
  providerMessageId: string;
  simulated: boolean;
};

export function deliveryLink(deliveryReference: string): string {
  return `${config.publicBaseUrl}/m/${deliveryReference}`;
}

export function buildDeliverySms(input: {
  senderName: string;
  recipientName: string;
  giftAmountPesewas: number;
  deliveryReference: string;
  subject: string;
  isSimulated: boolean;
}): string {
  const gift = (input.giftAmountPesewas / 100).toFixed(2);
  const label = input.isSimulated ? '[SIMULATED] ' : '';
  return `${label}${input.senderName} sent you "${input.subject}" and a GHS ${gift} gift on UbuntuPay. View it privately: ${deliveryLink(input.deliveryReference)}`;
}

export async function sendDeliverySms(input: {
  to: string;
  text: string;
}): Promise<SmsResult> {
  if (config.smsProvider === 'simulation') {
    return { providerMessageId: makeReference('SIM-SMS', 10), simulated: true };
  }

  if (!config.smsApiUrl) {
    throw new Error('SMS provider is not configured.');
  }

  let response: Response;
  try {
    response = await fetch(config.smsApiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.smsApiKey ? { Authorization: `Bearer ${config.smsApiKey}` } : {}),
      },
      body: JSON.stringify({
        to: input.to,
        from: config.smsSenderId,
        message: input.text,
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error('SMS provider could not be reached.');
  }

  if (!response.ok) {
    throw new Error(`SMS provider rejected the message (${response.status}).`);
  }

  const payload = (await response.json().catch(() => ({}))) as { id?: string; messageId?: string; message_id?: string };
  return {
    providerMessageId: payload.id ?? payload.messageId ?? payload.message_id ?? makeReference('SMS', 10),
    simulated: false,
  };
}
