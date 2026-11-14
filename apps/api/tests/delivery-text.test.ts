import { describe, expect, it } from 'vitest';
import { buildDeliverySms, deliveryLink } from '../src/lib/sms';
import { renderMessageBody } from '../src/services/delivery';

describe('renderMessageBody', () => {
  it('replaces recipient and sender placeholders with first names', () => {
    const rendered = renderMessageBody('Dear {name},\n\nWith love,\n{sender}', {
      recipientName: 'Ama Serwaa',
      senderName: 'Kojo Mensah',
    });
    expect(rendered).toBe('Dear Ama,\n\nWith love,\nKojo');
  });

  it('supports the legacy recipient token and years', () => {
    const rendered = renderMessageBody('Happy anniversary [Recipient’s name]. {years} years, {sender}.', {
      recipientName: 'Nana Yaa',
      senderName: 'Kwame',
      years: 5,
    });
    expect(rendered).toBe('Happy anniversary Nana. 5 years, Kwame.');
  });

  it('uses "many" for anniversaries without a year count', () => {
    expect(renderMessageBody('{years} years together', { recipientName: 'Ama', senderName: 'Kojo' })).toBe('many years together');
  });

  it('leaves unknown tokens untouched', () => {
    expect(renderMessageBody('Gift {amount}', { recipientName: 'Ama', senderName: 'Kojo' })).toBe('Gift {amount}');
  });
});

describe('delivery SMS', () => {
  const input = {
    senderName: 'Kojo Mensah',
    recipientName: 'Ama Serwaa',
    giftAmountPesewas: 5000,
    deliveryReference: 'UBP-DLV-ABCD1234',
    subject: 'A golden birthday',
    isSimulated: true,
  };

  it('labels simulated SMS and includes the private link', () => {
    const sms = buildDeliverySms(input);
    expect(sms.startsWith('[SIMULATED] ')).toBe(true);
    expect(sms).toContain('Kojo Mensah');
    expect(sms).toContain('"A golden birthday"');
    expect(sms).toContain('GHS 50.00');
    expect(sms).toContain('/m/UBP-DLV-ABCD1234');
    expect(sms).toBe(`[SIMULATED] Kojo Mensah sent you "A golden birthday" and a GHS 50.00 gift on UbuntuPay. View it privately: ${deliveryLink('UBP-DLV-ABCD1234')}`);
  });

  it('does not label live SMS as simulated', () => {
    const sms = buildDeliverySms({ ...input, isSimulated: false });
    expect(sms.startsWith('[SIMULATED]')).toBe(false);
    expect(sms).toContain('GHS 50.00');
  });

  it('formats the delivery link against the public base URL', () => {
    expect(deliveryLink('UBP-DLV-ABCD1234')).toMatch(/^https?:\/\/.+\/m\/UBP-DLV-ABCD1234$/);
  });
});
