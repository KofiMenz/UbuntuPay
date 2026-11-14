import { describe, expect, it } from 'vitest';
import { computeQuote, DEFAULT_FEES, isGiftAmountValid, rateToBps } from '../src/lib/money';

describe('gift limits', () => {
  it('accepts GHS 10 and GHS 1,000 inclusive', () => {
    expect(isGiftAmountValid(1000)).toBe(true);
    expect(isGiftAmountValid(100000)).toBe(true);
  });

  it('rejects amounts outside GHS 10 to GHS 1,000 and non-integers', () => {
    expect(isGiftAmountValid(999)).toBe(false);
    expect(isGiftAmountValid(100001)).toBe(false);
    expect(isGiftAmountValid(5000.5)).toBe(false);
  });

  it('honours custom fee configuration', () => {
    const fees = { ...DEFAULT_FEES, minGiftPesewas: 2000, maxGiftPesewas: 50000 };
    expect(isGiftAmountValid(1000, fees)).toBe(false);
    expect(isGiftAmountValid(2000, fees)).toBe(true);
  });
});

describe('computeQuote', () => {
  it('charges 10% commission and 1.95% processing on gift plus commission', () => {
    const quote = computeQuote(5000);
    expect(quote.commissionPesewas).toBe(500);
    expect(quote.processingFeePesewas).toBe(107);
    expect(quote.totalChargedPesewas).toBe(5607);
    expect(quote.netAmountPesewas).toBe(5000);
    expect(quote.commissionRate).toBe(0.1);
    expect(quote.processingRate).toBe(0.0195);
  });

  it('keeps the net amount equal to the gift at the minimum boundary', () => {
    const quote = computeQuote(1000);
    expect(quote.commissionPesewas).toBe(100);
    expect(quote.processingFeePesewas).toBe(21);
    expect(quote.totalChargedPesewas).toBe(1121);
    expect(quote.netAmountPesewas).toBe(1000);
  });

  it('supports admin-configured basis points', () => {
    const quote = computeQuote(10000, { commissionBps: 1200, processingBps: 200, minGiftPesewas: 1000, maxGiftPesewas: 100000 });
    expect(quote.commissionPesewas).toBe(1200);
    expect(quote.processingFeePesewas).toBe(224);
    expect(quote.totalChargedPesewas).toBe(11424);
    expect(quote.netAmountPesewas).toBe(10000);
  });

  it('rejects zero and non-integer gifts', () => {
    expect(() => computeQuote(0)).toThrow();
    expect(() => computeQuote(10.5)).toThrow();
  });
});

describe('rateToBps', () => {
  it('converts human rates to basis points', () => {
    expect(rateToBps(0.1)).toBe(1000);
    expect(rateToBps(0.0195)).toBe(195);
    expect(rateToBps(0.025)).toBe(250);
  });
});
