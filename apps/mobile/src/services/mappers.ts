import { COLLECTIONS } from '@/lib/constants';
import type {
  CollectionMeta,
  CollectionSlug,
  DeliveryEvent,
  MediaAttachment,
  Message,
  Notification,
  Recipient,
  SupportTicket,
  Template,
  Transaction,
  User,
} from '@/types';

import { assetUrl } from './api';

type ApiUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatarUrl?: string | null;
  verified?: boolean;
  createdAt: string;
};

type ApiRecipient = {
  id?: string;
  fullName: string;
  phone: string;
  network: Recipient['network'];
  email?: string | null;
  relationship?: string | null;
};

type ApiMedia = {
  url: string;
  type: 'image' | 'video';
  width?: number;
  height?: number;
  thumbnailUrl?: string | null;
  durationSeconds?: number;
};

type ApiEvent = {
  id: string;
  status: DeliveryEvent['status'];
  note: string;
  source: DeliveryEvent['source'];
  createdAt: string;
};

type ApiMessage = {
  id: string;
  reference: string;
  recipient: ApiRecipient;
  templateId?: string | null;
  template?: { id: string; slug: string; title: string } | null;
  subject: string;
  body: string;
  media?: ApiMedia[] | null;
  giftAmountPesewas: number;
  status: Message['status'];
  deliveryStatus: Message['deliveryStatus'];
  isSimulated: boolean;
  deliveryReference?: string | null;
  failureReason?: string | null;
  paidAt?: string | null;
  sentAt?: string | null;
  deliveredAt?: string | null;
  createdAt: string;
  transaction?: { reference: string; status: Transaction['status'] } | null;
  events?: ApiEvent[];
};

type ApiTransaction = {
  id: string;
  reference: string;
  messageId: string;
  status: Transaction['status'];
  giftAmountPesewas: number;
  commissionPesewas: number;
  processingFeePesewas: number;
  grossAmountPesewas: number;
  netAmountPesewas: number;
  currency: 'GHS';
  channel: Transaction['channel'];
  authorizationUrl?: string | null;
  isSimulated: boolean;
  createdAt: string;
  paidAt?: string | null;
  failureReason?: string | null;
};

type ApiNotification = {
  id: string;
  title: string;
  body: string;
  type: Notification['type'];
  read: boolean;
  createdAt: string;
  messageId?: string | null;
};

type ApiTicket = {
  id: string;
  reference: string;
  subject: string;
  category: string;
  status: SupportTicket['status'];
  priority: SupportTicket['priority'];
  createdAt: string;
  updatedAt: string;
  user?: { fullName: string };
  messages?: { id: string; authorRole: string; body: string; createdAt: string }[];
};

type ApiTemplate = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  body: string;
  isPremium: boolean;
  collectionSlug?: string | null;
};

type ApiCollection = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  colorHex: string;
  accentHex: string;
  sortOrder: number;
  templateCount?: number;
};

export function mapUser(user: ApiUser): User {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    avatarUrl: user.avatarUrl ?? undefined,
    verified: Boolean(user.verified),
    createdAt: user.createdAt,
  };
}

export function mapRecipient(recipient: ApiRecipient): Recipient {
  return {
    id: recipient.id ?? `rec_${recipient.phone}`,
    fullName: recipient.fullName,
    phone: recipient.phone,
    network: recipient.network,
    email: recipient.email ?? undefined,
    relationship: recipient.relationship ?? undefined,
  };
}

export function mapMedia(media: ApiMedia[] | null | undefined): MediaAttachment[] {
  return (media ?? []).map((item, index) => ({
    id: `${item.type}-${index}-${item.url.split('/').pop() ?? index}`,
    uri: assetUrl(item.url) ?? item.url,
    type: item.type,
    width: item.width ?? 0,
    height: item.height ?? 0,
    durationMs: item.durationSeconds ? Math.round(item.durationSeconds * 1000) : undefined,
  }));
}

export function mapEvent(event: ApiEvent): DeliveryEvent {
  return {
    id: event.id,
    status: event.status,
    note: event.note,
    source: event.source,
    createdAt: event.createdAt,
  };
}

export function mapMessage(
  message: ApiMessage,
  options: { collectionSlug?: CollectionSlug; collectionByTemplate?: Record<string, CollectionSlug> } = {},
): Message {
  const fallback = options.collectionSlug ?? 'gold';
  const fromTemplate = message.templateId ? options.collectionByTemplate?.[message.templateId] : undefined;
  return {
    id: message.id,
    reference: message.reference,
    recipient: mapRecipient(message.recipient),
    templateId: message.templateId ?? undefined,
    collectionSlug: fromTemplate ?? fallback,
    subject: message.subject,
    body: message.body,
    media: mapMedia(message.media),
    giftAmountPesewas: message.giftAmountPesewas,
    status: message.status,
    deliveryStatus: message.deliveryStatus,
    deliveryReference: message.deliveryReference ?? undefined,
    failureReason: message.failureReason ?? undefined,
    isSimulated: message.isSimulated,
    createdAt: message.createdAt,
    paidAt: message.paidAt ?? undefined,
    sentAt: message.sentAt ?? undefined,
    deliveredAt: message.deliveredAt ?? undefined,
    transactionRef: message.transaction?.reference,
    events: (message.events ?? []).map(mapEvent),
  };
}

export function mapTransaction(transaction: ApiTransaction): Transaction {
  return {
    id: transaction.id,
    reference: transaction.reference,
    messageId: transaction.messageId,
    grossAmountPesewas: transaction.grossAmountPesewas,
    giftAmountPesewas: transaction.giftAmountPesewas,
    commissionPesewas: transaction.commissionPesewas,
    processingFeePesewas: transaction.processingFeePesewas,
    netAmountPesewas: transaction.netAmountPesewas,
    currency: 'GHS',
    status: transaction.status,
    channel: transaction.channel,
    authorizationUrl: transaction.authorizationUrl ?? undefined,
    isSimulated: transaction.isSimulated,
    createdAt: transaction.createdAt,
    paidAt: transaction.paidAt ?? undefined,
    failureReason: transaction.failureReason ?? undefined,
  };
}

export function mapNotification(notification: ApiNotification): Notification {
  return {
    id: notification.id,
    title: notification.title,
    body: notification.body,
    type: notification.type,
    read: notification.read,
    createdAt: notification.createdAt,
    messageId: notification.messageId ?? undefined,
  };
}

export function mapTicket(ticket: ApiTicket): SupportTicket {
  const customerName = ticket.user?.fullName ?? 'You';
  return {
    id: ticket.id,
    reference: ticket.reference,
    subject: ticket.subject,
    category: ticket.category,
    status: ticket.status,
    priority: ticket.priority,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    replies: (ticket.messages ?? []).map((entry) => ({
      id: entry.id,
      author: entry.authorRole === 'USER' ? 'user' : 'support',
      authorName: entry.authorRole === 'USER' ? customerName : 'UbuntuPay Support',
      body: entry.body,
      createdAt: entry.createdAt,
    })),
  };
}

export function mapTemplate(template: ApiTemplate): Template {
  return {
    id: template.id,
    slug: template.slug,
    collectionSlug: (template.collectionSlug as CollectionSlug | undefined) ?? 'gold',
    title: template.title,
    subtitle: template.subtitle,
    category: template.category,
    body: template.body,
    isPremium: template.isPremium,
  };
}

export function mapCollections(collections: ApiCollection[]): CollectionMeta[] {
  return collections.map((collection) => {
    const base = COLLECTIONS.find((item) => item.slug === collection.slug);
    return {
      slug: collection.slug as CollectionSlug,
      name: collection.name,
      tagline: collection.tagline,
      description: collection.description,
      colorHex: collection.colorHex,
      accentHex: collection.accentHex,
      sortOrder: collection.sortOrder,
      icon: base?.icon ?? 'sparkles',
      monogram: base?.monogram ?? collection.name.slice(0, 1).toUpperCase(),
    };
  });
}
