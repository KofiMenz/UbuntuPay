import type { PlatformSetting } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { DEFAULT_FEES, type FeeRates } from '../lib/money';

export async function getSettings(): Promise<PlatformSetting> {
  return prisma.platformSetting.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton' },
  });
}

export function feeRates(settings: Pick<PlatformSetting, 'commissionBps' | 'processingBps' | 'minGiftPesewas' | 'maxGiftPesewas'>): FeeRates {
  return {
    commissionBps: settings.commissionBps,
    processingBps: settings.processingBps,
    minGiftPesewas: settings.minGiftPesewas,
    maxGiftPesewas: settings.maxGiftPesewas,
  };
}

export function serializeSettings(settings: PlatformSetting) {
  return {
    commissionRate: settings.commissionBps / 10000,
    processingRate: settings.processingBps / 10000,
    commissionBps: settings.commissionBps,
    processingBps: settings.processingBps,
    minGiftPesewas: settings.minGiftPesewas,
    maxGiftPesewas: settings.maxGiftPesewas,
    minGiftGhs: settings.minGiftPesewas / 100,
    maxGiftGhs: settings.maxGiftPesewas / 100,
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
    currency: 'GHS',
  };
}

export const FALLBACK_FEES = DEFAULT_FEES;
