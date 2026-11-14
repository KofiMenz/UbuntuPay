const BASE = 'http://localhost:4000';

async function call(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  if (!response.ok) {
    throw new Error(`${method} ${path} -> ${response.status} ${JSON.stringify(json).slice(0, 400)}`);
  }
  return json.data;
}

const log = (label, value) => console.log(label.padEnd(34), typeof value === 'string' ? value : JSON.stringify(value));

const auth = await call('/api/v1/auth/login', {
  method: 'POST',
  body: { email: 'kojo.mensah@example.com', password: 'UbuntuPay#2026' },
});
const token = auth.accessToken;
log('signed in as', auth.user.email);

const templates = await call('/api/v1/templates');
const template = templates.find((item) => item.slug === 'gold-birthday-radiance') ?? templates[0];
log('template', template.slug);

const created = await call('/api/v1/messages', {
  method: 'POST',
  token,
  body: {
    templateId: template.id,
    subject: 'E2E verification message',
    body: 'Hello {name}, this is an automated end-to-end check from {sender}.',
    recipient: { fullName: 'Ama Serwaa', phone: '+233551234567', network: 'MTN' },
    giftAmountPesewas: 5000,
  },
});
log('message created', created.id);
const messageId = created.id;

const init = await call('/api/v1/payments/initialize', {
  method: 'POST',
  token,
  body: { messageId, amountPesewas: 5000, network: 'MTN', phone: '+233551234567' },
});
const reference = init.payment.reference;
log('payment reference', reference);
log('payment mode', `${init.payment.mode} simulated=${init.payment.simulated}`);
log('quote', init.quote);

let state = await call(`/api/v1/payments/${reference}`, { token });
log('before approval', { payment: state.payment.status, message: state.message.status, delivery: state.message.deliveryStatus });

const approved = await call(`/api/v1/payments/${reference}/simulate`, {
  method: 'POST',
  token,
  body: { outcome: 'success' },
});
log('after approval', {
  payment: approved.payment.status,
  message: approved.message.status,
  delivery: approved.message.deliveryStatus,
  deliveryRef: approved.message.deliveryReference,
  simulated: approved.payment.simulated,
});
if (approved.message.status === 'DELIVERED' || approved.message.deliveryStatus === 'DELIVERED') {
  throw new Error('Message was marked delivered before a delivery confirmation.');
}
log('server delivery events', approved.message.events?.map((event) => `${event.status}:${event.source}`));

const delivered = await call(`/api/v1/payments/${reference}/simulate`, {
  method: 'POST',
  token,
  body: { outcome: 'success', deliveryStatus: 'DELIVERED' },
});
log('after delivery receipt', {
  payment: delivered.payment.status,
  message: delivered.message.status,
  delivery: delivered.message.deliveryStatus,
});
if (delivered.message.status !== 'DELIVERED') throw new Error('Delivery receipt was not recorded.');

const detail = await call(`/api/v1/messages/${messageId}`, { token });
log('message detail', { status: detail.status, delivery: detail.deliveryStatus, deliveryRef: detail.deliveryReference });

const page = await fetch(`${BASE}/m/${delivered.message.deliveryReference}`);
log('public delivery page', `${page.status} ${page.headers.get('content-type')}`);

const history = await call('/api/v1/transactions?limit=5', { token });
log('latest transactions', history.slice(0, 3).map((tx) => `${tx.reference}:${tx.status}:${tx.isSimulated ? 'sim' : 'live'}`));

console.log('\nE2E_SIMULATION_OK');
