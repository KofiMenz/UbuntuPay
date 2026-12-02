export type CollectionSlug = 'gold' | 'silver' | 'blue' | 'yellow' | 'miscellaneous' | 'inspiration';
export type NetworkCode = 'MTN' | 'TELECEL' | 'AT';
export type MessageStatus =
  | 'DRAFT'
  | 'AWAITING_PAYMENT'
  | 'PAYMENT_CONFIRMED'
  | 'PROCESSING'
  | 'SENT'
  | 'DELIVERED'
  | 'FAILED'
  | 'REFUNDED';
export type DeliveryStatus = 'PENDING' | 'PAYMENT_CONFIRMED' | 'PROCESSING' | 'SENT' | 'DELIVERED' | 'FAILED';
export type TransactionStatus = 'INITIALIZED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
export type TicketStatus = 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string;
  createdAt: string;
  verified: boolean;
}

export interface CollectionMeta {
  slug: CollectionSlug;
  name: string;
  tagline: string;
  description: string;
  colorHex: string;
  accentHex: string;
  sortOrder: number;
  icon: string;
  monogram: string;
}

export interface Template {
  id: string;
  slug: string;
  collectionSlug: CollectionSlug;
  title: string;
  subtitle: string;
  category: string;
  body: string;
  isPremium: boolean;
}

export interface Recipient {
  id: string;
  fullName: string;
  phone: string;
  network: NetworkCode;
  email?: string;
  relationship?: string;
}

export interface MediaAttachment {
  id: string;
  uri: string;
  type: 'image' | 'video';
  width: number;
  height: number;
  durationMs?: number;
  fileName?: string;
}

export interface Draft {
  templateId?: string;
  collectionSlug?: CollectionSlug;
  subject: string;
  body: string;
  recipient?: Recipient;
  media: MediaAttachment[];
  giftAmountPesewas: number;
}

export interface DeliveryEvent {
  id: string;
  status: DeliveryStatus;
  note: string;
  source: 'system' | 'paystack' | 'sms' | 'admin' | 'simulation';
  createdAt: string;
}

export interface Message {
  id: string;
  reference: string;
  recipient: Recipient;
  templateId?: string;
  collectionSlug: CollectionSlug;
  subject: string;
  body: string;
  media: MediaAttachment[];
  giftAmountPesewas: number;
  status: MessageStatus;
  deliveryStatus: DeliveryStatus;
  deliveryReference?: string;
  failureReason?: string;
  isSimulated: boolean;
  createdAt: string;
  paidAt?: string;
  sentAt?: string;
  deliveredAt?: string;
  transactionRef?: string;
  events: DeliveryEvent[];
}

export interface Transaction {
  id: string;
  reference: string;
  messageId: string;
  grossAmountPesewas: number;
  giftAmountPesewas: number;
  commissionPesewas: number;
  processingFeePesewas: number;
  netAmountPesewas: number;
  currency: 'GHS';
  status: TransactionStatus;
  channel: NetworkCode;
  paystackReference?: string;
  authorizationUrl?: string;
  isSimulated: boolean;
  createdAt: string;
  paidAt?: string;
  failureReason?: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  type: 'payment' | 'delivery' | 'system' | 'promo';
  read: boolean;
  createdAt: string;
  messageId?: string;
}

export interface TicketReply {
  id: string;
  author: 'user' | 'support';
  authorName: string;
  body: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  reference: string;
  subject: string;
  category: string;
  status: TicketStatus;
  priority: 'LOW' | 'NORMAL' | 'HIGH';
  createdAt: string;
  updatedAt: string;
  replies: TicketReply[];
}

export interface Preferences {
  pushNotifications: boolean;
  smsReceipts: boolean;
  emailUpdates: boolean;
  valueTransparency: boolean;
  liveApi: boolean;
}

export interface AppUserData {
  recipients: Recipient[];
  messages: Message[];
  transactions: Transaction[];
  notifications: Notification[];
  tickets: SupportTicket[];
}

export interface FeeQuote {
  giftAmountPesewas: number;
  commissionPesewas: number;
  processingFeePesewas: number;
  totalChargedPesewas: number;
  netAmountPesewas: number;
  commissionRate: number;
  processingRate: number;
  currency: 'GHS';
}
