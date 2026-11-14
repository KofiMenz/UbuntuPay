import fs from 'node:fs';
import path from 'node:path';
import { PrismaClient, type DeliverySource, type DeliveryStatus, type MessageStatus, type Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { computeQuote } from '../src/lib/money';

const prisma = new PrismaClient();

type RawTemplate = {
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  isPremium: boolean;
  body: string;
};

type RawCollection = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  colorHex: string;
  accentHex: string;
  sortOrder: number;
  templates: RawTemplate[];
};

const FEATURED = new Set([
  'gold-birthday-radiance',
  'blue-congratulations-excellence',
  'silver-thank-you-heart',
  'misc-love-always',
]);

function daysAgo(days: number, hours = 0): Date {
  return new Date(Date.now() - days * 86400000 - hours * 3600000);
}

const catalogPath = path.resolve(__dirname, '../../../docs/content-catalog.json');

async function seedCatalog(): Promise<void> {
  const raw = JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as { collections: RawCollection[] };
  for (const collection of raw.collections) {
    const saved = await prisma.collection.upsert({
      where: { slug: collection.slug },
      update: {
        name: collection.name,
        tagline: collection.tagline,
        description: collection.description,
        colorHex: collection.colorHex,
        accentHex: collection.accentHex,
        sortOrder: collection.sortOrder,
      },
      create: {
        id: `col_${collection.slug}`,
        slug: collection.slug,
        name: collection.name,
        tagline: collection.tagline,
        description: collection.description,
        colorHex: collection.colorHex,
        accentHex: collection.accentHex,
        sortOrder: collection.sortOrder,
      },
    });
    for (const template of collection.templates) {
      await prisma.template.upsert({
        where: { slug: template.slug },
        update: {
          collectionId: saved.id,
          title: template.title,
          subtitle: template.subtitle,
          category: template.category,
          body: template.body,
          isPremium: template.isPremium,
          isFeatured: FEATURED.has(template.slug),
        },
        create: {
          id: `tpl_${template.slug.replace(/-/g, '_')}`,
          slug: template.slug,
          collectionId: saved.id,
          title: template.title,
          subtitle: template.subtitle,
          category: template.category,
          body: template.body,
          isPremium: template.isPremium,
          isFeatured: FEATURED.has(template.slug),
        },
      });
    }
  }
  console.log(`Seeded ${raw.collections.length} collections and ${raw.collections.reduce((sum, c) => sum + c.templates.length, 0)} templates.`);
}

async function upsertUser(input: { fullName: string; email: string; phone: string; role: Role; passwordHash: string }): Promise<string> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    if (existing.role !== input.role) {
      await prisma.user.update({ where: { id: existing.id }, data: { role: input.role } });
    }
    return existing.id;
  }
  const user = await prisma.user.create({
    data: {
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      passwordHash: input.passwordHash,
      role: input.role,
      verified: true,
    },
  });
  return user.id;
}

type SeedMessage = {
  reference: string;
  templateSlug: string;
  subject: string;
  body: string;
  recipientFullName: string;
  recipientPhone: string;
  recipientNetwork: 'MTN' | 'TELECEL' | 'AT';
  giftAmountPesewas: number;
  status: MessageStatus;
  deliveryStatus: DeliveryStatus;
  deliveryReference?: string;
  isSimulated: boolean;
  paidDaysAgo?: number;
  sentDaysAgo?: number;
  deliveredDaysAgo?: number;
  createdAt: Date;
  failureReason?: string;
  transaction?: {
    reference: string;
    status: 'INITIALIZED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | 'PARTIALLY_REFUNDED';
    paidDaysAgo?: number;
    failureReason?: string;
    refunded?: boolean;
  };
  events: Array<{ status: DeliveryStatus; note: string; source: DeliverySource; daysAgo: number }>;
};

async function seedMessages(userId: string): Promise<void> {
  const templates = await prisma.template.findMany({ select: { id: true, slug: true } });
  const templateBySlug = new Map(templates.map((template) => [template.slug, template.id]));
  const supportId = (await prisma.user.findUnique({ where: { email: 'support@ubuntupay.com' } }))?.id;

  const messages: SeedMessage[] = [
    {
      reference: 'UBP-MSG-SEEDA01',
      templateSlug: 'gold-birthday-radiance',
      subject: 'Happy birthday, Efua',
      body: 'Happy birthday, Efua.\n\nToday the world gets to celebrate the gift of you — your laughter, your kindness, and the light you bring into every room. May this new year open every door you have been quietly hoping for.\n\nWith love, Kojo',
      recipientFullName: 'Efua Asante',
      recipientPhone: '+233241112223',
      recipientNetwork: 'MTN',
      giftAmountPesewas: 20000,
      status: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      deliveryReference: 'UBP-DLV-SEEDA01',
      isSimulated: true,
      paidDaysAgo: 6,
      sentDaysAgo: 6,
      deliveredDaysAgo: 5,
      createdAt: daysAgo(6, 4),
      transaction: { reference: 'UBP-PAY-SEEDA01', status: 'SUCCESS', paidDaysAgo: 6 },
      events: [
        { status: 'PAYMENT_CONFIRMED', note: 'SIMULATED PAYMENT confirmed by the local payment simulator.', source: 'SIMULATION', daysAgo: 6 },
        { status: 'PROCESSING', note: 'Message page prepared and SMS notification queued.', source: 'SYSTEM', daysAgo: 6 },
        { status: 'SENT', note: 'SIMULATED DELIVERY: SMS accepted by the local simulator. No real SMS was sent.', source: 'SIMULATION', daysAgo: 6 },
        { status: 'DELIVERED', note: 'SIMULATED DELIVERY RECEIPT recorded from the local simulator.', source: 'SIMULATION', daysAgo: 5 },
      ],
    },
    {
      reference: 'UBP-MSG-SEEDA02',
      templateSlug: 'blue-congratulations-excellence',
      subject: 'Congratulations, Kofi',
      body: 'Congratulations, Kofi.\n\nThis milestone belongs to you. Your discipline, patience and quiet excellence have brought you here, and I could not be prouder. May the next chapter be even brighter.\n\nWith pride, Ama',
      recipientFullName: 'Kofi Boateng',
      recipientPhone: '+233201234567',
      recipientNetwork: 'TELECEL',
      giftAmountPesewas: 10000,
      status: 'SENT',
      deliveryStatus: 'SENT',
      deliveryReference: 'UBP-DLV-SEEDA02',
      isSimulated: true,
      paidDaysAgo: 2,
      sentDaysAgo: 2,
      createdAt: daysAgo(2, 2),
      transaction: { reference: 'UBP-PAY-SEEDA02', status: 'SUCCESS', paidDaysAgo: 2 },
      events: [
        { status: 'PAYMENT_CONFIRMED', note: 'SIMULATED PAYMENT confirmed by the local payment simulator.', source: 'SIMULATION', daysAgo: 2 },
        { status: 'PROCESSING', note: 'Message page prepared and SMS notification queued.', source: 'SYSTEM', daysAgo: 2 },
        { status: 'SENT', note: 'SIMULATED DELIVERY: SMS accepted by the local simulator. No real SMS was sent.', source: 'SIMULATION', daysAgo: 2 },
      ],
    },
    {
      reference: 'UBP-MSG-SEEDA03',
      templateSlug: 'silver-thank-you-heart',
      subject: 'Thank you, Adjoa',
      body: 'Dear Adjoa,\n\nThank you for showing up when it mattered. Your kindness made a difficult week feel lighter, and I hope life returns every good thing you have given.\n\nWith gratitude, Kojo',
      recipientFullName: 'Adjoa Owusu',
      recipientPhone: '+233271234567',
      recipientNetwork: 'AT',
      giftAmountPesewas: 15000,
      status: 'PROCESSING',
      deliveryStatus: 'PROCESSING',
      deliveryReference: 'UBP-DLV-SEEDA03',
      isSimulated: true,
      paidDaysAgo: 0,
      createdAt: daysAgo(0, 3),
      transaction: { reference: 'UBP-PAY-SEEDA03', status: 'SUCCESS', paidDaysAgo: 0 },
      events: [
        { status: 'PAYMENT_CONFIRMED', note: 'SIMULATED PAYMENT confirmed by the local payment simulator.', source: 'SIMULATION', daysAgo: 0 },
        { status: 'PROCESSING', note: 'Message page prepared and SMS notification queued.', source: 'SYSTEM', daysAgo: 0 },
      ],
    },
    {
      reference: 'UBP-MSG-SEEDA04',
      templateSlug: 'gold-anniversary-everlasting',
      subject: 'Five beautiful years',
      body: 'Happy anniversary, Esi.\n\nSome love stories are written in grand gestures. Yours is written in shared laughter, promises kept, and the way you still choose each other. Here is to many more chapters.\n\nAlways, Kojo',
      recipientFullName: 'Esi Mensah',
      recipientPhone: '+233541234567',
      recipientNetwork: 'MTN',
      giftAmountPesewas: 5000,
      status: 'FAILED',
      deliveryStatus: 'FAILED',
      isSimulated: true,
      createdAt: daysAgo(1, 5),
      failureReason: 'SIMULATED PAYMENT was declined. No real money moved and no message was sent.',
      transaction: { reference: 'UBP-PAY-SEEDA04', status: 'FAILED', failureReason: 'Simulated mobile money decline.' },
      events: [
        { status: 'FAILED', note: 'SIMULATED PAYMENT declined: Simulated mobile money decline.', source: 'SIMULATION', daysAgo: 1 },
      ],
    },
    {
      reference: 'UBP-MSG-SEEDA05',
      templateSlug: 'misc-love-always',
      subject: 'Always, Ama',
      body: 'Dear Ama,\n\nWhatever this week asks of you, remember that you are loved, capable and never alone. I am cheering for you from right here.\n\nAlways, Kojo',
      recipientFullName: 'Ama Darko',
      recipientPhone: '+233241234568',
      recipientNetwork: 'MTN',
      giftAmountPesewas: 20000,
      status: 'AWAITING_PAYMENT',
      deliveryStatus: 'PENDING',
      isSimulated: true,
      createdAt: daysAgo(0, 1),
      transaction: { reference: 'UBP-PAY-SEEDA05', status: 'INITIALIZED' },
      events: [],
    },
    {
      reference: 'UBP-MSG-SEEDA06',
      templateSlug: 'yellow-sunshine',
      subject: 'A little sunshine',
      body: 'Dear Yaa,\n\nJust a small note to remind you that your kindness makes ordinary days better. Keep shining.\n\nWith warmth, Kojo',
      recipientFullName: 'Yaa Frimpong',
      recipientPhone: '+233561234567',
      recipientNetwork: 'AT',
      giftAmountPesewas: 10000,
      status: 'DELIVERED',
      deliveryStatus: 'DELIVERED',
      deliveryReference: 'UBP-DLV-SEEDA06',
      isSimulated: true,
      paidDaysAgo: 12,
      sentDaysAgo: 12,
      deliveredDaysAgo: 12,
      createdAt: daysAgo(12, 6),
      transaction: { reference: 'UBP-PAY-SEEDA06', status: 'REFUNDED', paidDaysAgo: 12, refunded: true },
      events: [
        { status: 'PAYMENT_CONFIRMED', note: 'SIMULATED PAYMENT confirmed by the local payment simulator.', source: 'SIMULATION', daysAgo: 12 },
        { status: 'SENT', note: 'SIMULATED DELIVERY: SMS accepted by the local simulator. No real SMS was sent.', source: 'SIMULATION', daysAgo: 12 },
        { status: 'DELIVERED', note: 'SIMULATED DELIVERY RECEIPT recorded from the local simulator.', source: 'SIMULATION', daysAgo: 12 },
      ],
    },
    {
      reference: 'UBP-MSG-SEEDA07',
      templateSlug: 'silver-friendship-anchor',
      subject: 'A note I keep rewriting',
      body: 'Dear Nana,\n\nI have started this note three times because none of the words feel big enough. I will keep trying — and I will bring it to you soon.\n\nWith love, Kojo',
      recipientFullName: 'Nana Adu',
      recipientPhone: '+233501234567',
      recipientNetwork: 'TELECEL',
      giftAmountPesewas: 10000,
      status: 'DRAFT',
      deliveryStatus: 'PENDING',
      isSimulated: true,
      createdAt: daysAgo(1, 9),
      events: [],
    },
  ];

  let created = 0;
  for (const spec of messages) {
    const existing = await prisma.message.findUnique({ where: { reference: spec.reference } });
    if (existing) continue;
    const templateId = templateBySlug.get(spec.templateSlug) ?? null;
    const quote = computeQuote(spec.giftAmountPesewas);
    const paidAt = spec.paidDaysAgo !== undefined ? daysAgo(spec.paidDaysAgo) : null;
    const sentAt = spec.sentDaysAgo !== undefined ? daysAgo(spec.sentDaysAgo) : null;
    const deliveredAt = spec.deliveredDaysAgo !== undefined ? daysAgo(spec.deliveredDaysAgo) : null;

    await prisma.recipient.upsert({
      where: { userId_phone: { userId, phone: spec.recipientPhone } },
      update: { fullName: spec.recipientFullName, network: spec.recipientNetwork },
      create: { userId, fullName: spec.recipientFullName, phone: spec.recipientPhone, network: spec.recipientNetwork },
    });

    const message = await prisma.message.create({
      data: {
        reference: spec.reference,
        userId,
        templateId,
        recipientFullName: spec.recipientFullName,
        recipientPhone: spec.recipientPhone,
        recipientNetwork: spec.recipientNetwork,
        subject: spec.subject,
        body: spec.body,
        renderedBody: spec.body,
        giftAmountPesewas: spec.giftAmountPesewas,
        status: spec.status,
        deliveryStatus: spec.deliveryStatus,
        isSimulated: spec.isSimulated,
        deliveryReference: spec.deliveryReference,
        paidAt,
        sentAt,
        deliveredAt,
        failureReason: spec.failureReason,
        createdAt: spec.createdAt,
        deliveryEvents: {
          create: spec.events.map((event) => ({
            status: event.status,
            note: event.note,
            source: event.source,
            metadata: { simulated: spec.isSimulated },
            createdAt: daysAgo(event.daysAgo),
          })),
        },
        transactions: spec.transaction
          ? {
              create: {
                reference: spec.transaction.reference,
                userId,
                status: spec.transaction.status,
                giftAmountPesewas: quote.giftAmountPesewas,
                commissionPesewas: quote.commissionPesewas,
                processingFeePesewas: quote.processingFeePesewas,
                totalChargedPesewas: quote.totalChargedPesewas,
                netAmountPesewas: quote.netAmountPesewas,
                commissionBps: 1000,
                processingBps: 195,
                currency: 'GHS',
                network: spec.recipientNetwork,
                phone: spec.recipientPhone,
                email: 'kojo.mensah@example.com',
                isSimulated: spec.isSimulated,
                failureReason: spec.transaction.failureReason,
                paidAt: spec.transaction.paidDaysAgo !== undefined ? daysAgo(spec.transaction.paidDaysAgo) : null,
                createdAt: spec.createdAt,
                ...(spec.transaction.refunded
                  ? {
                      refunds: {
                        create: {
                          amountPesewas: quote.totalChargedPesewas,
                          reason: 'Recipient could not be reached; goodwill refund.',
                          status: 'COMPLETED',
                          providerReference: 'SIM-REFUND-SEED001',
                          completedAt: daysAgo(10),
                          createdAt: daysAgo(11),
                        },
                      },
                    }
                  : {}),
              },
            }
          : undefined,
      },
    });

    if (spec.status === 'DELIVERED') {
      await prisma.notification.create({
        data: {
          userId,
          type: 'delivery',
          title: spec.isSimulated ? 'Simulated delivery confirmed' : 'Message delivered',
          body: `${spec.recipientFullName.split(' ')[0]} received your message${spec.isSimulated ? ' in the simulator. This is not a real delivery.' : '.'}`,
          messageId: message.id,
          createdAt: deliveredAt ?? new Date(),
        },
      });
    } else if (spec.status === 'SENT') {
      await prisma.notification.create({
        data: {
          userId,
          type: 'delivery',
          title: 'Simulated message sent',
          body: `Your message to ${spec.recipientFullName.split(' ')[0]} was handed to the SMS simulator. Delivery is not confirmed yet.`,
          messageId: message.id,
          createdAt: sentAt ?? new Date(),
        },
      });
    } else if (spec.status === 'FAILED') {
      await prisma.notification.create({
        data: {
          userId,
          type: 'payment',
          title: 'Simulated payment declined',
          body: 'The simulated mobile money payment was declined. No real money moved and no message was sent.',
          messageId: message.id,
          createdAt: daysAgo(1),
        },
      });
    }
    created += 1;
  }

  const ticket = await prisma.supportTicket.findUnique({ where: { reference: 'UBP-TKT-SEED01' } });
  if (ticket && supportId) {
    // keep existing seed ticket untouched
  } else if (!ticket) {
    await prisma.supportTicket.create({
      data: {
        reference: 'UBP-TKT-SEED01',
        userId,
        subject: 'Simulated payment says declined but I was not charged',
        category: 'Payment issue',
        status: 'PENDING',
        priority: 'NORMAL',
        assignedToId: supportId ?? null,
        createdAt: daysAgo(4),
        messages: {
          create: [
            {
              authorId: userId,
              authorRole: 'USER',
              body: 'I tried to pay for a birthday message with the simulator. It said declined, but I want to confirm no money moved.',
              createdAt: daysAgo(4),
            },
            {
              authorId: supportId ?? null,
              authorRole: 'SUPPORT',
              body: 'Thanks for checking. Simulated payments never move real money. Your payment reference shows a simulated decline, and no message was sent. Nothing will be charged.',
              createdAt: daysAgo(3, 22),
            },
          ],
        },
      },
    });
  }

  console.log(`Seeded ${created} demo messages and supporting data.`);
}

async function main(): Promise<void> {
  await seedCatalog();

  await prisma.platformSetting.upsert({
    where: { id: 'singleton' },
    update: {},
    create: {
      id: 'singleton',
      commissionBps: 1000,
      processingBps: 195,
      minGiftPesewas: 1000,
      maxGiftPesewas: 100000,
      supportEmail: 'support@ubuntupay.com',
      supportPhone: '+233 30 000 0000',
    },
  });

  const passwordHash = await bcrypt.hash('UbuntuPay#2026', 12);
  const superAdminId = await upsertUser({
    fullName: 'Akosua Mensah',
    email: 'admin@ubuntupay.com',
    phone: '+233240000001',
    role: 'SUPER_ADMIN',
    passwordHash,
  });
  await upsertUser({
    fullName: 'Kwesi Support',
    email: 'support@ubuntupay.com',
    phone: '+233240000002',
    role: 'SUPPORT',
    passwordHash,
  });
  await upsertUser({
    fullName: 'Efua Finance',
    email: 'finance@ubuntupay.com',
    phone: '+233240000003',
    role: 'FINANCE',
    passwordHash,
  });
  const customerId = await upsertUser({
    fullName: 'Kojo Mensah',
    email: 'kojo.mensah@example.com',
    phone: '+233241234567',
    role: 'USER',
    passwordHash,
  });

  await seedMessages(customerId);

  console.log('Seed complete.');
  console.log('Admin: admin@ubuntupay.com / UbuntuPay#2026 (SUPER_ADMIN)');
  console.log('Support: support@ubuntupay.com / UbuntuPay#2026');
  console.log('Finance: finance@ubuntupay.com / UbuntuPay#2026');
  console.log('Customer: kojo.mensah@example.com / UbuntuPay#2026');
  console.log('Every seeded payment and delivery is simulated and labelled as such.');
  if (!superAdminId) console.warn('Super admin seed was skipped unexpectedly.');
}

main()
  .catch((error) => {
    console.error('Seed failed', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
