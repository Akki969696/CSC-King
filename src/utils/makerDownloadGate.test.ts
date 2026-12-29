import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MAKER_DOWNLOAD_PRICE_INR,
  OWNER_FREE_EMAIL,
  buildMakerUpiPaymentUri,
  canDownloadDirectly,
  isOwnerFreeEmail,
  normalizePhoneNumber,
  normalizeUtrReference,
  validateUtrSubmission,
} from './makerDownloadGate.ts';

describe('makerDownloadGate pure logic', () => {
  it('enforces ₹2 download price constant', () => {
    assert.equal(MAKER_DOWNLOAD_PRICE_INR, 2);
  });

  it('grants free owner check only for verified owner email', () => {
    assert.equal(isOwnerFreeEmail(OWNER_FREE_EMAIL, true), true);
    assert.equal(isOwnerFreeEmail(`  ${OWNER_FREE_EMAIL.toUpperCase()}  `, true), true);
    assert.equal(isOwnerFreeEmail(OWNER_FREE_EMAIL, false), false);
    assert.equal(isOwnerFreeEmail('customer@example.com', true), false);
    assert.equal(isOwnerFreeEmail(null, true), false);
  });

  it('evaluates direct download allowance correctly', () => {
    assert.equal(canDownloadDirectly({ isAdmin: true, hasApprovedUnconsumedPayment: false }), true);
    assert.equal(canDownloadDirectly({ isAdmin: false, hasApprovedUnconsumedPayment: true }), true);
    assert.equal(canDownloadDirectly({ isAdmin: false, hasApprovedUnconsumedPayment: false }), false);
  });

  it('builds a valid ₹2 UPI payment URI with encoded parameters', () => {
    const uri = buildMakerUpiPaymentUri({
      upiId: '8530838781@ybl',
      payeeName: 'CSC King',
      toolId: 'biodata-maker',
      format: 'pdf',
    });
    assert.ok(uri.startsWith('upi://pay?'));
    assert.ok(uri.includes('pa=8530838781%40ybl'));
    assert.ok(uri.includes('am=2.00'));
    assert.ok(uri.includes('cu=INR'));
    assert.ok(uri.includes('tn=CSC%20King%20Biodata%20PDF'));
  });

  it('rejects invalid UPI ID when building URI', () => {
    assert.throws(() =>
      buildMakerUpiPaymentUri({
        upiId: 'invalid-upi',
        payeeName: 'CSC King',
        toolId: 'job-resume-maker',
        format: 'jpg',
      })
    );
  });

  it('normalizes Devanagari digits in phone numbers and UTR references', () => {
    assert.equal(normalizePhoneNumber('९८७६५४३२१०'), '9876543210');
    assert.equal(normalizePhoneNumber('+91 98765 43210'), '9876543210');
    assert.equal(normalizeUtrReference(' ४३४५ १२३४५६७८ '), '434512345678');
  });

  it('validates UTR submission payloads strictly', () => {
    const ok = validateUtrSubmission({
      payerName: 'राहुल पाटील',
      payerPhone: '९८७६५४३२१०',
      upiTransactionRef: '४३४५१२३४५६७८',
    });
    assert.equal(ok.valid, true);
    assert.equal(ok.payerPhone, '9876543210');
    assert.equal(ok.upiTransactionRef, '434512345678');

    const badName = validateUtrSubmission({
      payerName: 'अ',
      payerPhone: '9876543210',
      upiTransactionRef: '434512345678',
    });
    assert.equal(badName.valid, false);

    const badPhone = validateUtrSubmission({
      payerName: 'Rahul',
      payerPhone: '12345',
      upiTransactionRef: '434512345678',
    });
    assert.equal(badPhone.valid, false);

    const badUtr = validateUtrSubmission({
      payerName: 'Rahul',
      payerPhone: '9876543210',
      upiTransactionRef: '123',
    });
    assert.equal(badUtr.valid, false);
  });
});
