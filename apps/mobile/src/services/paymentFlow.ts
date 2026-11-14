import * as WebBrowser from 'expo-web-browser';

import type { Transaction } from '@/types';

const POLL_INTERVAL_MS = 2500;
const POLL_ATTEMPTS = 20;

function wait(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/**
 * Opens Paystack's hosted checkout, then asks the UbuntuPay API for the
 * authoritative status until the server confirms success or failure.
 * The client never marks a payment as successful on its own.
 */
export async function openHostedCheckout(input: {
  authorizationUrl: string;
  reference: string;
  refresh: (reference: string) => Promise<Transaction | undefined>;
}): Promise<void> {
  await WebBrowser.openBrowserAsync(input.authorizationUrl);
  for (let attempt = 0; attempt < POLL_ATTEMPTS; attempt += 1) {
    const latest = await input.refresh(input.reference);
    if (latest?.status === 'SUCCESS') return;
    if (latest?.status === 'FAILED') {
      throw new Error(latest.failureReason ?? 'The mobile money payment was not completed.');
    }
    await wait(POLL_INTERVAL_MS);
  }
  throw new Error(
    'We have not received confirmation from Paystack yet. Reopen this message from My Messages to check the payment again.',
  );
}
