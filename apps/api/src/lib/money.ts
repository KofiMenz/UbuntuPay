export type FeeRates = {
  commissionBps: number;
  processingBps: number;
  minGiftPesewas: number;
  maxGiftPesewas: number;
};

export type FeeQuote = {
  giftAmountPesewas: number;
  commissionPesewas: number;
  processingFeePesewas: number;
  totalChargedPesewas: number;
  netAmountPesewas: number;
  commissionRate: number;
  processingRate: number;
  currency: 'GHS';
};

export const DEFAULT_FEES: FeeRates = {
  commissionBps: 1000,
  processingBps: 195,
  minGiftPesewas: 1000,
  maxGiftPesewas: 100000,
};

export function isGiftAmountValid(amountPesewas: number, fees: FeeRates = DEFAULT_FEES): boolean {
  return Number.isInteger(amountPesewas) && amountPesewas >= fees.minGiftPesewas && amountPesewas <= fees.maxGiftPesewas;
}

export function computeQuote(giftAmountPesewas: number, fees: FeeRates = DEFAULT_FEES): FeeQuote {
  if (!Number.isInteger(giftAmountPesewas) || giftAmountPesewas <= 0) {
    throw new Error('Gift amount must be a positive integer in pesewas.');
  }
  const commissionPesewas = Math.round((giftAmountPesewas * fees.commissionBps) / 10000);
  const processingFeePesewas = Math.round(((giftAmountPesewas + commissionPesewas) * fees.processingBps) / 10000);
  const totalChargedPesewas = giftAmountPesewas + commissionPesewas + processingFeePesewas;
  return {
    giftAmountPesewas,
    commissionPesewas,
    processingFeePesewas,
    totalChargedPesewas,
    netAmountPesewas: totalChargedPesewas - commissionPesewas - processingFeePesewas,
    commissionRate: fees.commissionBps / 10000,
    processingRate: fees.processingBps / 10000,
    currency: 'GHS',
  };
}

export function rateToBps(rate: number): number {
  return Math.round(rate * 10000);
}
