import 'dotenv/config';
import path from 'node:path';

const isProduction = process.env.NODE_ENV === 'production';
const isTest = process.env.NODE_ENV === 'test';

const paymentMode = (process.env.PAYMENT_MODE === 'live' ? 'live' : process.env.PAYMENT_MODE === 'simulation' ? 'simulation' : process.env.PAYSTACK_SECRET_KEY ? 'live' : 'simulation') as 'live' | 'simulation';

if (isProduction) {
  if (!process.env.JWT_ACCESS_SECRET) throw new Error('JWT_ACCESS_SECRET is required in production.');
  if (!process.env.REFRESH_TOKEN_PEPPER) throw new Error('REFRESH_TOKEN_PEPPER is required in production.');
  if (paymentMode === 'live' && !process.env.PAYSTACK_SECRET_KEY) throw new Error('PAYSTACK_SECRET_KEY is required when PAYMENT_MODE=live.');
}

const int = (value: string | undefined, fallback: number): number => {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const boolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
};

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  isProduction,
  isTest,
  port: int(process.env.PORT, 4000),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL ?? `http://localhost:${int(process.env.PORT, 4000)}`).replace(/\/+$/, ''),
  publicWebUrl: (process.env.PUBLIC_WEB_URL ?? 'http://localhost:8081').replace(/\/+$/, ''),
  adminOrigin: process.env.ADMIN_ORIGIN ?? 'http://localhost:5173',
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173,http://localhost:8081,http://localhost:8082,http://localhost:19006')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL ?? '',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET ?? (isProduction ? '' : 'ubuntupay-development-access-secret-change-me'),
  refreshTokenPepper: process.env.REFRESH_TOKEN_PEPPER ?? (isProduction ? '' : 'ubuntupay-development-refresh-pepper-change-me'),
  accessTokenTtl: process.env.ACCESS_TOKEN_TTL ?? '15m',
  refreshTokenDays: int(process.env.REFRESH_TOKEN_DAYS, 30),
  paymentMode,
  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY ?? '',
  allowSimulatedPayments: !isProduction && boolean(process.env.ALLOW_SIMULATED_PAYMENTS, true),
  smsProvider: (process.env.SMS_PROVIDER ?? 'simulation').toLowerCase() as 'simulation' | 'http',
  smsApiUrl: process.env.SMS_API_URL ?? '',
  smsApiKey: process.env.SMS_API_KEY ?? '',
  smsSenderId: process.env.SMS_SENDER_ID ?? 'UbuntuPay',
  smsWebhookSecret: process.env.SMS_WEBHOOK_SECRET ?? '',
  fcmServiceAccountJson: process.env.FCM_SERVICE_ACCOUNT_JSON ?? '',
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? 'uploads'),
  maxImageBytes: int(process.env.MAX_IMAGE_MB, 8) * 1024 * 1024,
  maxVideoBytes: int(process.env.MAX_VIDEO_MB, 50) * 1024 * 1024,
} as const;

export const isPaymentSimulation = config.paymentMode === 'simulation';
export const simulationsAllowed = config.allowSimulatedPayments && config.paymentMode === 'simulation' && !config.isProduction;
