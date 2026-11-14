import { Router } from 'express';
import { config } from '../config';
import { prisma } from '../lib/prisma';
import { renderMessageBody } from '../services/delivery';

export const publicMessageRouter = Router();

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName;
}

function mediaUrl(url: string): string {
  return url.startsWith('http://') || url.startsWith('https://') ? url : `${config.publicBaseUrl}${url.startsWith('/') ? '' : '/'}${url}`;
}

function pageShell(title: string, body: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" />
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #F7F2FD; color: #1D1530; display: grid; place-items: center; padding: 24px; }
  .wrap { width: 100%; max-width: 560px; }
  .brand { display: flex; align-items: center; gap: 10px; justify-content: center; margin-bottom: 18px; }
  .seal { width: 38px; height: 38px; border-radius: 19px; background: #F6B900; color: #2B0658; display: grid; place-items: center; font-weight: 800; font-size: 11px; letter-spacing: .5px; }
  .brand-name { font-weight: 800; letter-spacing: .4px; color: #4B0C91; }
  .card { background: #FFFFFF; border: 1px solid #E9DFF5; border-radius: 28px; padding: 30px; box-shadow: 0 24px 60px rgba(75,12,145,.10); position: relative; overflow: hidden; }
  .card::after { content: ''; position: absolute; inset: 0 0 auto auto; width: 190px; height: 190px; background: radial-gradient(circle at top right, rgba(246,185,0,.22), transparent 65%); pointer-events: none; }
  .eyebrow { font-size: 10px; letter-spacing: 2px; text-transform: uppercase; color: #9A6500; font-weight: 700; }
  h1 { font-family: Georgia, 'Times New Roman', serif; font-size: 32px; line-height: 1.12; margin: 6px 0 10px; letter-spacing: -.5px; }
  .recipient { color: #6B5E80; font-size: 14px; margin-bottom: 22px; }
  .body { white-space: pre-wrap; font-size: 16px; line-height: 1.75; color: #2E2440; }
  .media { display: grid; gap: 10px; margin-top: 20px; }
  .media img, .media video { width: 100%; border-radius: 18px; display: block; background: #f2edf8; }
  .gift { margin-top: 24px; display: flex; align-items: center; justify-content: space-between; gap: 12px; background: linear-gradient(135deg, #FFF1BF, #FDF9EF); border: 1px solid rgba(246,185,0,.28); border-radius: 18px; padding: 16px 18px; }
  .gift span { font-size: 11px; font-weight: 700; letter-spacing: 1.2px; text-transform: uppercase; color: #805300; }
  .gift strong { font-size: 24px; color: #2B0658; }
  .from { margin-top: 24px; padding-top: 18px; border-top: 1px solid #EEE7F6; color: #6B5E80; font-size: 14px; }
  .sim { margin-bottom: 18px; border-radius: 14px; border: 1px solid #E4B64D; background: #FFF8E4; color: #744A00; padding: 10px 12px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; text-align: center; }
  .foot { text-align: center; color: #8B7EA0; font-size: 11px; margin-top: 16px; line-height: 1.6; }
  .empty { text-align: center; padding: 20px 4px; }
  .empty h1 { font-size: 27px; }
  .empty p { color: #6B5E80; font-size: 14px; line-height: 1.6; }
  @media (max-width: 480px) { .card { padding: 24px; border-radius: 22px; } h1 { font-size: 28px; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="brand"><div class="seal">GHS</div><div class="brand-name">UbuntuPay</div></div>
  ${body}
  <div class="foot">Send. Celebrate. Connect.<br />A private message from MindsEYE Cr8tive Ltd.</div>
</div>
</body>
</html>`;
}

publicMessageRouter.get('/:reference', async (req, res) => {
  const message = await prisma.message.findUnique({
    where: { deliveryReference: req.params.reference },
    include: { user: { select: { fullName: true } } },
  });

  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; img-src 'self' https: data:; media-src 'self' https:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  );

  if (!message || !message.paidAt || !['SENT', 'DELIVERED'].includes(message.status)) {
    res.status(404).type('html').send(
      pageShell(
        'Message unavailable',
        `<div class="card empty"><div class="eyebrow">UbuntuPay</div><h1>This message isn’t available.</h1><p>The link may be incomplete, or the delivery is still being confirmed. Ask the sender to check their delivery status.</p></div>`,
      ),
    );
    return;
  }

  const rendered = message.renderedBody ?? renderMessageBody(message.body, {
    recipientName: message.recipientFullName,
    senderName: message.user.fullName,
  });
  const media = Array.isArray(message.media) ? (message.media as Array<{ url?: string; type?: string }>) : [];
  const mediaHtml = media
    .filter((item) => typeof item.url === 'string')
    .map((item) =>
      item.type === 'video'
        ? `<video controls playsinline preload="metadata" src="${escapeHtml(mediaUrl(item.url!))}"></video>`
        : `<img loading="lazy" alt="A photo attached to this message" src="${escapeHtml(mediaUrl(item.url!))}" />`,
    )
    .join('');

  const gift = `GHS ${(message.giftAmountPesewas / 100).toFixed(2)}`;
  res.type('html').send(
    pageShell(
      message.subject,
      `<div class="card">
        ${message.isSimulated ? '<div class="sim">Simulated delivery — no real money or SMS</div>' : ''}
        <div class="eyebrow">A message for you</div>
        <h1>${escapeHtml(message.subject)}</h1>
        <div class="recipient">Dear ${escapeHtml(firstName(message.recipientFullName))},</div>
        <div class="body">${escapeHtml(rendered)}</div>
        ${mediaHtml ? `<div class="media">${mediaHtml}</div>` : ''}
        <div class="gift"><span>A gift with this message</span><strong>${gift}</strong></div>
        <div class="from">With warmth,<br /><strong>${escapeHtml(message.user.fullName)}</strong></div>
      </div>`,
    ),
  );
});
