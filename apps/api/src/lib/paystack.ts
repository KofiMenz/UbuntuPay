import crypto from 'node:crypto';
import { config } from '../config';
import { ApiError } from './errors';

const PAYSTACK_BASE = 'https://api.paystack.co';

export type PaystackInitializeResult = {
  authorization_url: string;
  access_code: string;
  reference: string;
};

export type PaystackVerifyResult = {
  status: string;
  reference: string;
  amount: number;
  currency: string;
  id: number;
  channel?: string;
  gateway_response?: string;
  paid_at?: string;
};

export type PaystackRefundResult = {
  id: number;
  status: string;
  reference?: string;
  amount?: number;
};

async function paystackRequest<T>(path: string, init: RequestInit): Promise<T> {
  if (!config.paystackSecretKey) throw new ApiError(503, 'PAYMENT_PROVIDER_UNAVAILABLE', 'Live payments are not configured.');
  let response: Response;
  try {
    response = await fetch(`${PAYSTACK_BASE}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${config.paystackSecretKey}`,
        'Content-Type': 'application/json',
        ...(init.headers ?? {}),
      },
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new ApiError(502, 'PAYMENT_PROVIDER_ERROR', 'We could not reach the payment provider. Please try again.');
  }
  const payload = (await response.json().catch(() => null)) as
    | { status?: boolean; message?: string; data?: T }
    | null;
  if (!response.ok || !payload?.status || !payload.data) {
    console.warn('[paystack] request failed', { path, status: response.status, message: payload?.message });
    throw new ApiError(502, 'PAYMENT_PROVIDER_ERROR', 'The payment provider could not start this payment. Please try again.');
  }
  return payload.data;
}

export async function initializePaystackTransaction(input: {
  email: string;
  amountPesewas: number;
  reference: string;
  metadata: Record<string, unknown>;
  phone?: string;
}): Promise<PaystackInitializeResult> {
  return paystackRequest<PaystackInitializeResult>('/transaction/initialize', {
    method: 'POST',
    body: JSON.stringify({
      email: input.email,
      amount: input.amountPesewas,
      currency: 'GHS',
      reference: input.reference,
      channels: ['mobile_money'],
      mobile_money: input.phone ? { phone: input.phone.replace('+', '') } : undefined,
      metadata: input.metadata,
    }),
  });
}

export async function verifyPaystackTransaction(reference: string): Promise<PaystackVerifyResult> {
  return paystackRequest<PaystackVerifyResult>(`/transaction/verify/${encodeURIComponent(reference)}`, { method: 'GET' });
}

export async function createPaystackRefund(input: {
  reference: string;
  amountPesewas: number;
  reason: string;
}): Promise<PaystackRefundResult> {
  return paystackRequest<PaystackRefundResult>('/refund', {
    method: 'POST',
    body: JSON.stringify({
      transaction: input.reference,
      amount: input.amountPesewas,
      merchant_note: input.reason,
    }),
  });
}

export function isValidPaystackSignature(rawBody: Buffer | undefined, signature: string | undefined): boolean {
  if (!rawBody || !signature || !config.paystackSecretKey) return false;
  const expected = crypto.createHmac('sha512', config.paystackSecretKey).update(rawBody).digest('hex');
  const expectedBuffer = Buffer.from(expected);
  const receivedBuffer = Buffer.from(signature.toLowerCase());
  return expectedBuffer.length === receivedBuffer.length && crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
}
