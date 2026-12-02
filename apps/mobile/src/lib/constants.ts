import type { CollectionMeta, DeliveryStatus, FeeQuote, MessageStatus, NetworkCode, TransactionStatus } from '@/types';

export const OWNER = 'MindsEYE Cr8tive Ltd';
export const TAGLINE = 'Send. Celebrate. Connect.';
export const CURRENCY = 'GHS';
export const MIN_GIFT_PESEWAS = 1000;
export const MAX_GIFT_PESEWAS = 100000;
export const QUICK_AMOUNTS_PESEWAS = [1000, 2000, 5000, 10000, 20000, 50000, 100000] as const;
export const COMMISSION_RATE = 0.1;
export const PROCESSING_RATE = 0.0195;

export const NETWORKS: { code: NetworkCode; name: string; short: string; hint: string; color: string; tint: string }[] = [
  { code: 'MTN', name: 'MTN MoMo', short: 'MTN', hint: '024, 054, 055, 059', color: '#F6B900', tint: '#FFF6DA' },
  { code: 'TELECEL', name: 'Telecel Cash', short: 'Telecel', hint: '020, 050', color: '#C8374A', tint: '#FDECEF' },
  { code: 'AT', name: 'AT Money', short: 'AT', hint: '026, 027, 056, 057', color: '#1769E8', tint: '#E9F1FE' },
];

export const COLLECTIONS: CollectionMeta[] = [
  {
    slug: 'gold',
    name: 'Gold',
    tagline: "Celebrate life's finest moments",
    description: 'Birthdays, anniversaries, weddings and premium celebrations, wrapped in warmth and gold.',
    colorHex: '#F6B900',
    accentHex: '#FFF1BF',
    sortOrder: 1,
    icon: 'sparkles',
    monogram: 'G',
  },
  {
    slug: 'silver',
    name: 'Silver',
    tagline: 'Gratitude, beautifully expressed',
    description: 'Appreciation, gratitude, friendship and recognition for the people who quietly shape our lives.',
    colorHex: '#C0C0C0',
    accentHex: '#F2F2F5',
    sortOrder: 2,
    icon: 'ribbon-outline',
    monogram: 'S',
  },
  {
    slug: 'blue',
    name: 'Blue',
    tagline: 'For the courage to keep going',
    description: 'Encouragement, achievements and congratulations for every brave step forward.',
    colorHex: '#1769E8',
    accentHex: '#DDEAFF',
    sortOrder: 3,
    icon: 'trophy-outline',
    monogram: 'B',
  },
  {
    slug: 'yellow',
    name: 'Yellow',
    tagline: 'Small gestures, bright days',
    description: 'Happiness, everyday kindness and positive wishes that make ordinary days feel special.',
    colorHex: '#FFD21F',
    accentHex: '#FFF7CC',
    sortOrder: 4,
    icon: 'sunny-outline',
    monogram: 'Y',
  },
  {
    slug: 'miscellaneous',
    name: 'Miscellaneous',
    tagline: 'For every moment words matter',
    description: "Condolences, apologies, sympathy, love and support — the words that hold us together in life's most tender moments.",
    colorHex: '#7B5C97',
    accentHex: '#EFE8F6',
    sortOrder: 5,
    icon: 'heart-outline',
    monogram: 'M',
  },
  {
    slug: 'inspiration',
    name: 'Inspiration',
    tagline: 'Faith, courage and words of light',
    description: 'Motivational encouragement and scripture-based messages for strength, hope and new beginnings.',
    colorHex: '#0A2C63',
    accentHex: '#FFF1BF',
    sortOrder: 6,
    icon: 'book-outline',
    monogram: 'I',
  },
];

export const collectionBySlug = (slug: string | undefined): CollectionMeta =>
  COLLECTIONS.find((c) => c.slug === slug) ?? COLLECTIONS[0];

export const MESSAGE_STATUS_META: Record<MessageStatus, { label: string; tone: 'gold' | 'blue' | 'green' | 'red' | 'neutral' }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  AWAITING_PAYMENT: { label: 'Awaiting payment', tone: 'gold' },
  PAYMENT_CONFIRMED: { label: 'Payment confirmed', tone: 'blue' },
  PROCESSING: { label: 'Processing', tone: 'blue' },
  SENT: { label: 'Sent', tone: 'blue' },
  DELIVERED: { label: 'Delivered', tone: 'green' },
  FAILED: { label: 'Failed', tone: 'red' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
};

export const DELIVERY_STATUS_META: Record<DeliveryStatus, { label: string; tone: 'gold' | 'blue' | 'green' | 'red' | 'neutral' }> = {
  PENDING: { label: 'Pending', tone: 'neutral' },
  PAYMENT_CONFIRMED: { label: 'Payment confirmed', tone: 'gold' },
  PROCESSING: { label: 'Processing', tone: 'blue' },
  SENT: { label: 'Sent', tone: 'blue' },
  DELIVERED: { label: 'Delivered', tone: 'green' },
  FAILED: { label: 'Failed', tone: 'red' },
};

export const TRANSACTION_STATUS_META: Record<TransactionStatus, { label: string; tone: 'gold' | 'blue' | 'green' | 'red' | 'neutral' }> = {
  INITIALIZED: { label: 'Initialized', tone: 'neutral' },
  PENDING: { label: 'Pending', tone: 'gold' },
  SUCCESS: { label: 'Successful', tone: 'green' },
  FAILED: { label: 'Failed', tone: 'red' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
  PARTIALLY_REFUNDED: { label: 'Partly refunded', tone: 'neutral' },
};

export const FEE_HELP = 'UbuntuPay charges a 10% service fee on the gift. Mobile money processing fees are added at checkout.';

export function computeQuote(amountPesewas: number, commissionRate = COMMISSION_RATE, processingRate = PROCESSING_RATE): FeeQuote {
  const gift = Math.round(amountPesewas);
  const commission = Math.round(gift * commissionRate);
  const processingFee = Math.round((gift + commission) * processingRate);
  const totalCharged = gift + commission + processingFee;
  return {
    giftAmountPesewas: gift,
    commissionPesewas: commission,
    processingFeePesewas: processingFee,
    totalChargedPesewas: totalCharged,
    netAmountPesewas: gift,
    commissionRate,
    processingRate,
    currency: 'GHS',
  };
}

export const TEMPLATE_PLACEHOLDERS = ['{name}', '{sender}', '{years}', '{relationship}'] as const;
