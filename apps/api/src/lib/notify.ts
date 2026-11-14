import { prisma } from './prisma';
import { sendPush } from './fcm';

type NotificationInput = {
  userId: string;
  type: 'payment' | 'delivery' | 'support' | 'system' | 'security';
  title: string;
  body: string;
  messageId?: string;
  transactionId?: string;
};

export async function notifyUser(input: NotificationInput) {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      messageId: input.messageId,
      transactionId: input.transactionId,
    },
  });

  try {
    const tokens = await prisma.deviceToken.findMany({ where: { userId: input.userId }, select: { token: true } });
    await sendPush(
      tokens.map((item) => item.token),
      {
        title: input.title,
        body: input.body,
        data: {
          type: input.type,
          ...(input.messageId ? { messageId: input.messageId } : {}),
          ...(input.transactionId ? { transactionId: input.transactionId } : {}),
        },
      },
    );
  } catch (error) {
    console.warn('[notifications] push fan-out failed', error);
  }

  return notification;
}

export async function notifyMany(inputs: NotificationInput[]): Promise<void> {
  await Promise.all(inputs.map((input) => notifyUser(input)));
}
