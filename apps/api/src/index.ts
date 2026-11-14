import { createApp } from './app';
import { config, isPaymentSimulation, simulationsAllowed } from './config';
import { ensureUploadDirectory } from './lib/fcm';
import { prisma } from './lib/prisma';
import { pruneExpiredRefreshTokens } from './services/auth';

async function main(): Promise<void> {
  ensureUploadDirectory();
  await prisma.$connect();

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`UbuntuPay API listening on ${config.publicBaseUrl}`);
    console.log(
      isPaymentSimulation
        ? `PAYMENT_MODE=simulation${simulationsAllowed ? ' — simulated payments are clearly labelled and local only.' : ' — simulation endpoints are disabled.'}`
        : 'PAYMENT_MODE=live — payments are verified with Paystack server-side.',
    );
    console.log(`SMS_PROVIDER=${config.smsProvider}${config.smsProvider === 'simulation' ? ' — no real SMS will be sent.' : ''}`);
  });

  const cleanup = setInterval(() => {
    void pruneExpiredRefreshTokens().catch((error) => console.warn('[auth] refresh token cleanup failed', error));
  }, 24 * 60 * 60 * 1000);
  cleanup.unref();

  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received, shutting down.`);
    clearInterval(cleanup);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('unhandledRejection', (reason) => {
    console.error('[process] unhandled rejection', reason);
  });
}

main().catch(async (error) => {
  console.error('[startup] UbuntuPay API could not start.', error);
  await prisma.$disconnect().catch(() => undefined);
  process.exit(1);
});
