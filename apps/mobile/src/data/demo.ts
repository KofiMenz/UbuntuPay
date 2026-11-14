import { templates } from '@/lib/catalog';
import { computeQuote } from '@/lib/constants';
import { applyTemplate } from '@/lib/format';
import type { AppUserData, DeliveryEvent, Message, Recipient, Transaction, User } from '@/types';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

export const DEMO_EMAIL = 'ama@ubuntupay.com';
export const DEMO_PASSWORD = 'UbuntuPay#2026';

export const demoUser: User = {
  id: 'usr_demo_ama',
  fullName: 'Ama Serwaa Mensah',
  email: DEMO_EMAIL,
  phone: '0245128890',
  createdAt: daysAgo(184),
  verified: true,
};

export const demoRecipients: Recipient[] = [
  { id: 'rec_kojo', fullName: 'Kojo Boateng', phone: '0244123456', network: 'MTN', email: 'kojo.b@example.com', relationship: 'Friend' },
  { id: 'rec_efua', fullName: 'Efua Asante', phone: '0205557788', network: 'TELECEL', relationship: 'Sister' },
  { id: 'rec_nana', fullName: 'Nana Yaw Owusu', phone: '0279001122', network: 'AT', relationship: 'Colleague' },
  { id: 'rec_akosua', fullName: 'Akosua Frimpong', phone: '0551029344', network: 'MTN', email: 'akosua.f@example.com', relationship: 'Aunt' },
];

const template = (slug: string) => templates.find((t) => t.slug === slug)!;

function eventsFor(deliveredHoursAgo: number, status: 'delivered' | 'sent' | 'processing' | 'failed'): DeliveryEvent[] {
  const base = deliveredHoursAgo;
  const ev = (hours: number, s: DeliveryEvent['status'], note: string): DeliveryEvent => ({
    id: `evt_${Math.random().toString(36).slice(2, 9)}`,
    status: s,
    note,
    source: 'simulation',
    createdAt: hoursAgo(hours),
  });
  const list: DeliveryEvent[] = [
    ev(base + 0.15, 'PAYMENT_CONFIRMED', 'Payment verified by UbuntuPay (simulated).'),
    ev(base + 0.1, 'PROCESSING', 'Message page prepared and SMS notification queued.'),
  ];
  if (status !== 'processing') list.push(ev(base + 0.05, 'SENT', 'SMS notification accepted by the delivery provider (simulated).'));
  if (status === 'delivered') list.push(ev(base, 'DELIVERED', 'Simulated delivery receipt received from the SMS provider.'));
  if (status === 'failed') list.push(ev(base, 'FAILED', 'Mobile money payment was declined by the provider.'));
  return list;
}

function quote(amount: number) {
  return computeQuote(amount);
}

function makeTransaction(
  id: string,
  reference: string,
  messageId: string,
  amount: number,
  status: Transaction['status'],
  channel: Transaction['channel'],
  createdAt: string,
  paidAt?: string,
  failureReason?: string,
): Transaction {
  const q = quote(amount);
  return {
    id,
    reference,
    messageId,
    grossAmountPesewas: q.totalChargedPesewas,
    giftAmountPesewas: q.giftAmountPesewas,
    commissionPesewas: q.commissionPesewas,
    processingFeePesewas: q.processingFeePesewas,
    netAmountPesewas: q.netAmountPesewas,
    currency: 'GHS',
    status,
    channel,
    paystackReference: `ps_${reference.toLowerCase().replace(/-/g, '')}`,
    isSimulated: true,
    createdAt,
    paidAt,
    failureReason,
  };
}

const kojoMsg: Message = {
  id: 'msg_kojo_bday',
  reference: 'UBP-MSG-7K2M9Q',
  recipient: demoRecipients[0],
  templateId: template('gold-birthday-radiance').id,
  collectionSlug: 'gold',
  subject: 'A golden birthday for Kojo',
  body: applyTemplate(template('gold-birthday-radiance').body, { name: 'Kojo', sender: 'Ama' }),
  media: [],
  giftAmountPesewas: 20000,
  status: 'DELIVERED',
  deliveryStatus: 'DELIVERED',
  deliveryReference: 'UBPD-9F3K2A',
  isSimulated: true,
  createdAt: daysAgo(2),
  paidAt: hoursAgo(47),
  sentAt: hoursAgo(46.9),
  deliveredAt: hoursAgo(46.8),
  transactionRef: 'UBP-PAY-8J4M2P',
  events: eventsFor(46.8, 'delivered'),
};

const efuaMsg: Message = {
  id: 'msg_efua_anni',
  reference: 'UBP-MSG-3P8W1L',
  recipient: demoRecipients[1],
  templateId: template('gold-anniversary-everlasting').id,
  collectionSlug: 'gold',
  subject: 'Happy anniversary, Efua',
  body: applyTemplate(template('gold-anniversary-everlasting').body, { name: 'Efua', sender: 'Ama', years: 'Ten' }),
  media: [],
  giftAmountPesewas: 50000,
  status: 'SENT',
  deliveryStatus: 'SENT',
  deliveryReference: 'UBPD-2L8X4C',
  isSimulated: true,
  createdAt: daysAgo(1),
  paidAt: hoursAgo(23),
  sentAt: hoursAgo(22.9),
  transactionRef: 'UBP-PAY-5H1R7N',
  events: eventsFor(22.9, 'sent'),
};

const nanaMsg: Message = {
  id: 'msg_nana_congrats',
  reference: 'UBP-MSG-6D4T9R',
  recipient: demoRecipients[2],
  templateId: template('blue-exam-success').id,
  collectionSlug: 'blue',
  subject: 'Brilliant results, Nana',
  body: applyTemplate(template('blue-exam-success').body, { name: 'Nana', sender: 'Ama' }),
  media: [],
  giftAmountPesewas: 10000,
  status: 'PROCESSING',
  deliveryStatus: 'PROCESSING',
  deliveryReference: 'UBPD-7Q3V5B',
  isSimulated: true,
  createdAt: hoursAgo(1),
  paidAt: hoursAgo(0.8),
  transactionRef: 'UBP-PAY-4C9B6E',
  events: eventsFor(0.7, 'processing'),
};

const akosuaMsg: Message = {
  id: 'msg_akosua_sympathy',
  reference: 'UBP-MSG-1M7K3S',
  recipient: demoRecipients[3],
  templateId: template('misc-condolence-holding-you').id,
  collectionSlug: 'miscellaneous',
  subject: 'Holding you in love',
  body: applyTemplate(template('misc-condolence-holding-you').body, { name: 'Auntie Akosua', sender: 'Ama' }),
  media: [],
  giftAmountPesewas: 30000,
  status: 'DELIVERED',
  deliveryStatus: 'DELIVERED',
  deliveryReference: 'UBPD-8R5H1D',
  isSimulated: true,
  createdAt: daysAgo(5),
  paidAt: hoursAgo(119.8),
  sentAt: hoursAgo(119.7),
  deliveredAt: hoursAgo(119.6),
  transactionRef: 'UBP-PAY-9T6N3F',
  events: eventsFor(119.6, 'delivered'),
};

const yaaMsg: Message = {
  id: 'msg_yaa_thanks',
  reference: 'UBP-MSG-5B2Y8N',
  recipient: { id: 'rec_yaa', fullName: 'Yaa Amponsah', phone: '0247778899', network: 'MTN', relationship: 'Cousin' },
  templateId: template('yellow-thinking-of-you').id,
  collectionSlug: 'yellow',
  subject: 'Just because',
  body: applyTemplate(template('yellow-thinking-of-you').body, { name: 'Yaa', sender: 'Ama' }),
  media: [],
  giftAmountPesewas: 5000,
  status: 'DELIVERED',
  deliveryStatus: 'DELIVERED',
  deliveryReference: 'UBPD-4N8K2M',
  isSimulated: true,
  createdAt: daysAgo(8),
  paidAt: hoursAgo(191.8),
  sentAt: hoursAgo(191.7),
  deliveredAt: hoursAgo(191.6),
  transactionRef: 'UBP-PAY-2G7S5J',
  events: eventsFor(191.6, 'delivered'),
};

const kofiMsg: Message = {
  id: 'msg_kofi_failed',
  reference: 'UBP-MSG-4F6H2T',
  recipient: { id: 'rec_kofi', fullName: 'Kofi Mensah', phone: '0240001111', network: 'MTN', relationship: 'Neighbour' },
  templateId: template('blue-keep-going-believe').id,
  collectionSlug: 'blue',
  subject: 'Do not give up now',
  body: applyTemplate(template('blue-keep-going-believe').body, { name: 'Kofi', sender: 'Ama' }),
  media: [],
  giftAmountPesewas: 10000,
  status: 'FAILED',
  deliveryStatus: 'FAILED',
  failureReason: 'The mobile money payment was declined. No message was sent and no fee was charged.',
  isSimulated: true,
  createdAt: daysAgo(3),
  transactionRef: 'UBP-PAY-6V2D9A',
  events: eventsFor(71, 'failed'),
};

const draftMsg: Message = {
  id: 'msg_draft_thanks',
  reference: 'UBP-MSG-9C1Q6W',
  recipient: { id: 'rec_adjoa', fullName: 'Adjoa Nyarko', phone: '0201234567', network: 'TELECEL' },
  templateId: template('silver-thank-you-heart').id,
  collectionSlug: 'silver',
  subject: 'Thank you, Adjoa',
  body: applyTemplate(template('silver-thank-you-heart').body, { name: 'Adjoa', sender: 'Ama' }),
  media: [],
  giftAmountPesewas: 20000,
  status: 'DRAFT',
  deliveryStatus: 'PENDING',
  isSimulated: true,
  createdAt: hoursAgo(3),
  events: [],
};

export const demoMessages: Message[] = [nanaMsg, efuaMsg, kojoMsg, draftMsg, kofiMsg, akosuaMsg, yaaMsg];

export const demoTransactions: Transaction[] = [
  makeTransaction('txn_nana', 'UBP-PAY-4C9B6E', nanaMsg.id, 10000, 'SUCCESS', 'AT', nanaMsg.createdAt, nanaMsg.paidAt),
  makeTransaction('txn_efua', 'UBP-PAY-5H1R7N', efuaMsg.id, 50000, 'SUCCESS', 'TELECEL', efuaMsg.createdAt, efuaMsg.paidAt),
  makeTransaction('txn_kojo', 'UBP-PAY-8J4M2P', kojoMsg.id, 20000, 'SUCCESS', 'MTN', kojoMsg.createdAt, kojoMsg.paidAt),
  makeTransaction('txn_akosua', 'UBP-PAY-9T6N3F', akosuaMsg.id, 30000, 'SUCCESS', 'MTN', akosuaMsg.createdAt, akosuaMsg.paidAt),
  makeTransaction('txn_yaa', 'UBP-PAY-2G7S5J', yaaMsg.id, 5000, 'SUCCESS', 'MTN', yaaMsg.createdAt, yaaMsg.paidAt),
  makeTransaction('txn_kofi', 'UBP-PAY-6V2D9A', kofiMsg.id, 10000, 'FAILED', 'MTN', kofiMsg.createdAt, undefined, 'Declined by mobile money provider.'),
];

export const demoData: AppUserData = {
  recipients: demoRecipients,
  messages: demoMessages,
  transactions: demoTransactions,
  notifications: [
    {
      id: 'ntf_1',
      title: 'Message delivered',
      body: 'Kojo Boateng received your birthday message and GHS 200.00 gift (simulated delivery).',
      type: 'delivery',
      read: false,
      createdAt: hoursAgo(46.8),
      messageId: kojoMsg.id,
    },
    {
      id: 'ntf_2',
      title: 'Payment confirmed',
      body: 'Your GHS 105.09 payment for Nana Yaw Owusu is confirmed. We are preparing the message.',
      type: 'payment',
      read: false,
      createdAt: hoursAgo(0.8),
      messageId: nanaMsg.id,
    },
    {
      id: 'ntf_3',
      title: 'A payment needs attention',
      body: 'Your mobile money payment to Kofi Mensah was declined. No fee was charged.',
      type: 'payment',
      read: true,
      createdAt: daysAgo(3),
      messageId: kofiMsg.id,
    },
    {
      id: 'ntf_4',
      title: 'Welcome to UbuntuPay',
      body: 'Send a meaningful message with a gift in minutes. Explore the Gold collection for life’s biggest moments.',
      type: 'system',
      read: true,
      createdAt: daysAgo(30),
    },
  ],
  tickets: [
    {
      id: 'tkt_1',
      reference: 'UBP-TIX-8K2D4M',
      subject: 'Delivery status for Kojo’s message',
      category: 'Delivery',
      status: 'RESOLVED',
      priority: 'NORMAL',
      createdAt: daysAgo(2),
      updatedAt: daysAgo(1),
      replies: [
        {
          id: 'rep_1',
          author: 'user',
          authorName: 'Ama Serwaa Mensah',
          body: 'How long does delivery usually take after payment?',
          createdAt: daysAgo(2),
        },
        {
          id: 'rep_2',
          author: 'support',
          authorName: 'Adwoa · UbuntuPay Support',
          body: 'Hello Ama, most messages are delivered within minutes. We can see your message was delivered and the gift reached the recipient. Thank you for using UbuntuPay.',
          createdAt: daysAgo(1),
        },
      ],
    },
    {
      id: 'tkt_2',
      reference: 'UBP-TIX-3T7N9B',
      subject: 'Adding a video to my message',
      category: 'Sending',
      status: 'OPEN',
      priority: 'LOW',
      createdAt: hoursAgo(20),
      updatedAt: hoursAgo(20),
      replies: [
        {
          id: 'rep_3',
          author: 'user',
          authorName: 'Ama Serwaa Mensah',
          body: 'Can I attach a short video along with my photo?',
          createdAt: hoursAgo(20),
        },
      ],
    },
  ],
};
