import type { Network } from '@prisma/client';

const PREFIXES: Array<{ prefix: string; network: Network }> = [
  { prefix: '024', network: 'MTN' },
  { prefix: '025', network: 'MTN' },
  { prefix: '053', network: 'MTN' },
  { prefix: '054', network: 'MTN' },
  { prefix: '055', network: 'MTN' },
  { prefix: '059', network: 'MTN' },
  { prefix: '020', network: 'TELECEL' },
  { prefix: '050', network: 'TELECEL' },
  { prefix: '026', network: 'AT' },
  { prefix: '027', network: 'AT' },
  { prefix: '056', network: 'AT' },
  { prefix: '057', network: 'AT' },
];

const MOBILE_PREFIXES = new Set(PREFIXES.map((item) => item.prefix));

/** Normalises Ghana mobile numbers to +233XXXXXXXXX. Returns '' when invalid. */
export function normalizeGhanaPhone(input: string): string {
  const digits = input.replace(/[^\d+]/g, '').replace(/^\+/, '');
  let local = '';
  if (digits.startsWith('233') && digits.length === 12) local = `0${digits.slice(3)}`;
  else if (digits.startsWith('0') && digits.length === 10) local = digits;
  else if (digits.length === 9) local = `0${digits}`;
  if (!/^0(2|3|5)\d{8}$/.test(local)) return '';
  if (!MOBILE_PREFIXES.has(local.slice(0, 3))) return '';
  return `+233${local.slice(1)}`;
}

export function isValidGhanaPhone(input: string): boolean {
  return normalizeGhanaPhone(input) !== '';
}

export function networkFromPhone(input: string): Network {
  const normalized = normalizeGhanaPhone(input);
  const local = normalized ? `0${normalized.slice(4)}` : input.replace(/\D/g, '').slice(0, 3);
  return PREFIXES.find((item) => local.startsWith(item.prefix))?.network ?? 'MTN';
}

export function phoneLookupVariants(input: string): string[] {
  const normalized = normalizeGhanaPhone(input);
  if (!normalized) return [input];
  return [normalized, `0${normalized.slice(4)}`, normalized.slice(4)];
}
