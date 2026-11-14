export type Role = 'USER' | 'SUPPORT' | 'FINANCE' | 'ADMIN' | 'SUPER_ADMIN';
export type StaffRole = Exclude<Role, 'USER'>;
export type Network = 'MTN' | 'TELECEL' | 'AT';
export type UserStatus = 'ACTIVE' | 'SUSPENDED';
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
export type RefundStatus = 'REQUESTED' | 'APPROVED' | 'PROCESSING' | 'COMPLETED' | 'REJECTED' | 'FAILED';
export type TicketStatus = 'OPEN' | 'PENDING' | 'RESOLVED' | 'CLOSED';
export type TicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export type PageMeta = { page: number; limit: number; total: number; pages: number };

export type User = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: Role;
  status: UserStatus;
  verified: boolean;
  avatarUrl: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  messageCount?: number;
  transactionCount?: number;
};

export type UserDetail = User & {
  recipients?: number;
  tickets?: number;
  recentMessages?: Array<{ id: string; reference: string; subject: string; status: MessageStatus; createdAt: string }>;
  recentTransactions?: Array<{
    id: string;
    reference: string;
    status: TransactionStatus;
    totalChargedPesewas: number;
    isSimulated: boolean;
    createdAt: string;
  }>;
};

export type Collection = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  colorHex: string;
  accentHex: string;
  sortOrder: number;
  isActive: boolean;
  templateCount: number;
};

export type Template = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  body: string;
  coverImageUrl: string | null;
  isPremium: boolean;
  isFeatured: boolean;
  isActive: boolean;
  collectionSlug?: string;
  collection?: { slug: string; name: string; colorHex: string; accentHex: string };
  createdAt: string;
  updatedAt: string;
};

export type Transaction = {
  id: string;
  reference: string;
  messageId: string;
  status: TransactionStatus;
  giftAmountPesewas: number;
  commissionPesewas: number;
  processingFeePesewas: number;
  totalChargedPesewas: number;
  grossAmountPesewas: number;
  netAmountPesewas: number;
  currency: string;
  network: Network | null;
  channel: Network | null;
  phone: string | null;
  email: string | null;
  provider: string;
  providerReference?: string | null;
  authorizationUrl?: string | null;
  isSimulated: boolean;
  simulated: boolean;
  failureReason: string | null;
  paidAt: string | null;
  createdAt: string;
  user?: { id: string; fullName: string; email: string };
  message?: { id: string; reference: string; subject: string; status: MessageStatus; isSimulated?: boolean } | null;
};

export type Refund = {
  id: string;
  amountPesewas: number;
  reason: string;
  status: RefundStatus;
  providerReference: string | null;
  transactionId: string;
  transaction?: { id: string; reference: string; isSimulated: boolean; message?: { id: string; reference: string } };
  requestedBy: { id: string; fullName: string } | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Delivery = {
  id: string;
  reference: string;
  subject: string;
  recipient: string;
  recipientPhone: string;
  network: Network;
  status: MessageStatus;
  deliveryStatus: DeliveryStatus;
  deliveryReference: string | null;
  providerMessageId: string | null;
  failureReason: string | null;
  isSimulated: boolean;
  paidAt: string | null;
  sentAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; fullName: string; email: string };
  lastEvent: { id: string; status: string; note: string; source: string; createdAt: string } | null;
};

export type Ticket = {
  id: string;
  reference: string;
  subject: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedToId: string | null;
  assignedTo: { id: string; fullName: string; email: string } | null;
  user?: { id: string; fullName: string; email: string };
  messages?: Array<{ id: string; authorId: string; authorRole: string; body: string; createdAt: string }>;
  messageCount?: number;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Settings = {
  commissionRate: number;
  processingRate: number;
  commissionBps: number;
  processingBps: number;
  minGiftPesewas: number;
  maxGiftPesewas: number;
  minGiftGhs: number;
  maxGiftGhs: number;
  supportEmail: string;
  supportPhone: string;
  currency: string;
};

export type Stats = {
  range: '7d' | '30d' | '90d';
  from: string;
  to: string;
  users: { total: number; new: number };
  messages: { total: number; new: number; paid: number; delivered: number };
  deliveryRate: number;
  real: {
    gmvPesewas: number;
    giftPesewas: number;
    commissionPesewas: number;
    processingFeesPesewas: number;
    netPesewas: number;
    count: number;
    refundedPesewas: number;
    currency: string;
  };
  simulated: {
    gmvPesewas: number;
    giftPesewas: number;
    commissionPesewas: number;
    processingFeesPesewas: number;
    netPesewas: number;
    count: number;
    label: string;
    currency: string;
  };
  series: Array<{ date: string; gmvPesewas: number; commissionPesewas: number; transactions: number; simulatedGmvPesewas: number }>;
};

export type AuditLog = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: unknown;
  ipAddress: string | null;
  actor: { id: string; fullName: string; email: string; role: Role } | null;
  createdAt: string;
};

export type FinancialReport = {
  from: string;
  to: string;
  includeSimulated: boolean;
  currency: string;
  summary: {
    transactionCount: number;
    giftPesewas: number;
    commissionPesewas: number;
    processingFeesPesewas: number;
    grossPesewas: number;
    netPesewas: number;
    simulatedGrossPesewas: number;
  };
  rows: Array<{
    reference: string;
    messageReference: string;
    customer: string;
    email: string;
    phone: string;
    network: string;
    status: string;
    giftPesewas: number;
    commissionPesewas: number;
    processingFeePesewas: number;
    grossPesewas: number;
    netPesewas: number;
    simulated: boolean;
    paidAt: string;
  }>;
};

export type Session = {
  user: User;
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: 'Bearer';
};
