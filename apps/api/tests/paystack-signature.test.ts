import crypto from 'node:crypto';
import { beforeAll, describe, expect, it, vi } from 'vitest';

const SECRET = 'sk_test_ubuntupay_signature';

let isValidPaystackSignature: (rawBody: Buffer | undefined, signature: string | undefined) => boolean;

beforeAll(async () => {
  vi.stubEnv('PAYSTACK_SECRET_KEY', SECRET);
  vi.resetModules();
  ({ isValidPaystackSignature } = await import('../src/lib/paystack'));
});

function sign(body: string): string {
  return crypto.createHmac('sha512', SECRET).update(body).digest('hex');
}

describe('Paystack webhook signatures', () => {
  it('accepts a valid HMAC SHA512 signature', () => {
    const body = JSON.stringify({ event: 'charge.success', data: { reference: 'UBP-PAY-ABCD1234' } });
    expect(isValidPaystackSignature(Buffer.from(body), sign(body))).toBe(true);
  });

  it('accepts an uppercase hex signature', () => {
    const body = '{"event":"charge.success"}';
    expect(isValidPaystackSignature(Buffer.from(body), sign(body).toUpperCase())).toBe(true);
  });

  it('rejects a tampered body', () => {
    const body = '{"event":"charge.success","data":{"amount":5000}}';
    const tampered = '{"event":"charge.success","data":{"amount":999999}}';
    expect(isValidPaystackSignature(Buffer.from(tampered), sign(body))).toBe(false);
  });

  it('rejects a missing signature or raw body', () => {
    expect(isValidPaystackSignature(Buffer.from('{}'), undefined)).toBe(false);
    expect(isValidPaystackSignature(undefined, sign('{}'))).toBe(false);
    expect(isValidPaystackSignature(Buffer.from('{}'), '')).toBe(false);
  });

  it('rejects a signature of the wrong length without throwing', () => {
    expect(isValidPaystackSignature(Buffer.from('{}'), 'deadbeef')).toBe(false);
  });
});
