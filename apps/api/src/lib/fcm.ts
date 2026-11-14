import fs from 'node:fs';
import path from 'node:path';
import admin from 'firebase-admin';
import { config } from '../config';

type ServiceAccount = {
  project_id: string;
  client_email: string;
  private_key: string;
};

let app: admin.app.App | null = null;
let initialised = false;

function firebaseApp(): admin.app.App | null {
  if (initialised) return app;
  initialised = true;
  if (!config.fcmServiceAccountJson) return null;
  try {
    const serviceAccount = JSON.parse(config.fcmServiceAccountJson) as ServiceAccount;
    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) return null;
    app = admin.initializeApp(
      {
        credential: admin.credential.cert({
          projectId: serviceAccount.project_id,
          clientEmail: serviceAccount.client_email,
          privateKey: serviceAccount.private_key.replace(/\\n/g, '\n'),
        }),
      },
      'ubuntupay',
    );
    return app;
  } catch (error) {
    console.warn('[fcm] service account could not be loaded; push notifications are disabled.', error);
    return null;
  }
}

export async function sendPush(
  tokens: string[],
  payload: { title: string; body: string; data?: Record<string, string> },
): Promise<void> {
  if (tokens.length === 0) return;
  const instance = firebaseApp();
  if (!instance) return;
  try {
    const result = await admin.messaging(instance).sendEachForMulticast({
      tokens,
      notification: { title: payload.title, body: payload.body },
      data: payload.data,
    });
    const invalid: string[] = [];
    result.responses.forEach((response, index) => {
      if (!response.success) {
        const code = response.error?.code ?? '';
        if (code.includes('registration-token-not-registered') || code.includes('invalid-argument')) invalid.push(tokens[index]);
      }
    });
    if (invalid.length > 0) {
      const { prisma } = await import('./prisma');
      await prisma.deviceToken.deleteMany({ where: { token: { in: invalid } } });
    }
  } catch (error) {
    console.warn('[fcm] push delivery failed', error);
  }
}

export function ensureUploadDirectory(): void {
  fs.mkdirSync(config.uploadDir, { recursive: true });
  fs.mkdirSync(path.join(config.uploadDir, 'media'), { recursive: true });
}
