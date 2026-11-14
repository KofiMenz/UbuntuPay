import type {
  Collection,
  DeliveryEvent,
  Message,
  Notification,
  Recipient,
  Refund,
  SupportTicket,
  Template,
  TicketMessage,
  Transaction,
  User,
} from '@prisma/client';

export function serializeUser(user: User) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    verified: user.verified,
    avatarUrl: user.avatarUrl,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export function serializeCollection(collection: Collection & { _count?: { templates: number } }, includeTemplates = false, templates: Template[] = []) {
  return {
    id: collection.id,
    slug: collection.slug,
    name: collection.name,
    tagline: collection.tagline,
    description: collection.description,
    colorHex: collection.colorHex,
    accentHex: collection.accentHex,
    sortOrder: collection.sortOrder,
    isActive: collection.isActive,
    templateCount: collection._count?.templates ?? templates.length,
    ...(includeTemplates ? { templates: templates.map((template) => serializeTemplate(template)) } : {}),
  };
}

type TemplateWithCollection = Template & { collection?: Pick<Collection, 'slug' | 'name' | 'colorHex' | 'accentHex'> };

export function serializeTemplate(template: TemplateWithCollection) {
  return {
    id: template.id,
    slug: template.slug,
    title: template.title,
    subtitle: template.subtitle,
    category: template.category,
    body: template.body,
    coverImageUrl: template.coverImageUrl,
    isPremium: template.isPremium,
    isFeatured: template.isFeatured,
    isActive: template.isActive,
    collectionSlug: template.collection?.slug,
    collection: template.collection
      ? {
          slug: template.collection.slug,
          name: template.collection.name,
          colorHex: template.collection.colorHex,
          accentHex: template.collection.accentHex,
        }
      : undefined,
    createdAt: template.createdAt,
    updatedAt: template.updatedAt,
  };
}

export function serializeRecipient(recipient: Recipient) {
  return {
    id: recipient.id,
    fullName: recipient.fullName,
    phone: recipient.phone,
    network: recipient.network,
    email: recipient.email,
    relationship: recipient.relationship,
    createdAt: recipient.createdAt,
    updatedAt: recipient.updatedAt,
  };
}

export function serializeTransaction(transaction: Transaction) {
  return {
    id: transaction.id,
    reference: transaction.reference,
    messageId: transaction.messageId,
    status: transaction.status,
    giftAmountPesewas: transaction.giftAmountPesewas,
    commissionPesewas: transaction.commissionPesewas,
    processingFeePesewas: transaction.processingFeePesewas,
    totalChargedPesewas: transaction.totalChargedPesewas,
    grossAmountPesewas: transaction.totalChargedPesewas,
    netAmountPesewas: transaction.netAmountPesewas,
    currency: transaction.currency,
    network: transaction.network,
    channel: transaction.network,
    phone: transaction.phone,
    email: transaction.email,
    provider: transaction.provider,
    providerReference: transaction.providerReference,
    authorizationUrl: transaction.authorizationUrl,
    accessCode: transaction.accessCode,
    isSimulated: transaction.isSimulated,
    simulated: transaction.isSimulated,
    failureReason: transaction.failureReason,
    paidAt: transaction.paidAt,
    createdAt: transaction.createdAt,
  };
}

export function serializeEvent(event: DeliveryEvent) {
  return {
    id: event.id,
    status: event.status,
    note: event.note,
    source: event.source,
    metadata: event.metadata ?? undefined,
    createdAt: event.createdAt,
  };
}

type MessageWithRelations = Message & {
  deliveryEvents?: DeliveryEvent[];
  transactions?: Transaction[];
  template?: Pick<Template, 'id' | 'slug' | 'title'> | null;
};

export function serializeMessage(message: MessageWithRelations, options: { detail?: boolean } = {}) {
  const latestTransaction = message.transactions?.[0];
  const media = Array.isArray(message.media) ? message.media : [];
  return {
    id: message.id,
    reference: message.reference,
    recipient: {
      fullName: message.recipientFullName,
      phone: message.recipientPhone,
      network: message.recipientNetwork,
      email: message.recipientEmail,
    },
    templateId: message.templateId,
    template: message.template
      ? { id: message.template.id, slug: message.template.slug, title: message.template.title }
      : undefined,
    subject: message.subject,
    body: message.body,
    renderedBody: message.renderedBody,
    media,
    giftAmountPesewas: message.giftAmountPesewas,
    status: message.status,
    deliveryStatus: message.deliveryStatus,
    isSimulated: message.isSimulated,
    deliveryReference: message.deliveryReference,
    failureReason: message.failureReason,
    paidAt: message.paidAt,
    sentAt: message.sentAt,
    deliveredAt: message.deliveredAt,
    refundedAt: message.refundedAt,
    createdAt: message.createdAt,
    updatedAt: message.updatedAt,
    transaction: latestTransaction
      ? {
          reference: latestTransaction.reference,
          status: latestTransaction.status,
          isSimulated: latestTransaction.isSimulated,
          totalChargedPesewas: latestTransaction.totalChargedPesewas,
        }
      : undefined,
    ...(options.detail
      ? {
          transactions: message.transactions?.map((transaction) => serializeTransaction(transaction)) ?? [],
          events: message.deliveryEvents?.map((event) => serializeEvent(event)) ?? [],
        }
      : {}),
  };
}

export function serializeNotification(notification: Notification) {
  return {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    messageId: notification.messageId,
    read: Boolean(notification.readAt),
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  };
}

type TicketWithRelations = SupportTicket & {
  messages?: TicketMessage[];
  user?: Pick<User, 'id' | 'fullName' | 'email'>;
  assignedTo?: Pick<User, 'id' | 'fullName' | 'email'> | null;
};

export function serializeTicket(ticket: TicketWithRelations) {
  return {
    id: ticket.id,
    reference: ticket.reference,
    subject: ticket.subject,
    category: ticket.category,
    status: ticket.status,
    priority: ticket.priority,
    assignedToId: ticket.assignedToId,
    assignedTo: ticket.assignedTo
      ? { id: ticket.assignedTo.id, fullName: ticket.assignedTo.fullName, email: ticket.assignedTo.email }
      : null,
    user: ticket.user ? { id: ticket.user.id, fullName: ticket.user.fullName, email: ticket.user.email } : undefined,
    messages: ticket.messages?.map((message) => ({
      id: message.id,
      authorId: message.authorId,
      authorRole: message.authorRole,
      body: message.body,
      createdAt: message.createdAt,
    })),
    closedAt: ticket.closedAt,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

type RefundWithRelations = Refund & {
  transaction?: (Transaction & { message?: Pick<Message, 'id' | 'reference'> | null }) | null;
  requestedBy?: Pick<User, 'id' | 'fullName'> | null;
};

export function serializeRefund(refund: RefundWithRelations) {
  return {
    id: refund.id,
    amountPesewas: refund.amountPesewas,
    reason: refund.reason,
    status: refund.status,
    providerReference: refund.providerReference,
    transactionId: refund.transactionId,
    transaction: refund.transaction
      ? {
          id: refund.transaction.id,
          reference: refund.transaction.reference,
          isSimulated: refund.transaction.isSimulated,
          message: refund.transaction.message ?? undefined,
        }
      : undefined,
    requestedBy: refund.requestedBy ? { id: refund.requestedBy.id, fullName: refund.requestedBy.fullName } : null,
    completedAt: refund.completedAt,
    createdAt: refund.createdAt,
    updatedAt: refund.updatedAt,
  };
}

export function serializeAdminUser(user: User & { _count?: { messages: number; transactions: number } }) {
  return {
    ...serializeUser(user),
    messageCount: user._count?.messages,
    transactionCount: user._count?.transactions,
  };
}
