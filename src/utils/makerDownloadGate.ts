export type PaidMakerToolId =
  | 'biodata-maker'
  | 'wedding-invitation'
  | 'job-resume-maker'
  | 'visiting-card-maker';

export type MakerDownloadFormat = 'pdf' | 'jpg' | 'png' | 'whatsapp' | 'print';

export type MakerPaymentStatus = 'pending_verification' | 'paid' | 'rejected';

export const MAKER_DOWNLOAD_PRICE_INR = 2;

export const OWNER_FREE_EMAIL = 'akshayas04041998@gmail.com';

export const MAKER_TOOL_LABELS: Record<
  PaidMakerToolId,
  { mr: string; en: string; shortMr: string; shortEn: string }
> = {
  'biodata-maker': {
    mr: 'मराठी विवाह बायोडाटा मेकर',
    en: 'Marathi Marriage Biodata Maker',
    shortMr: 'विवाह बायोडाटा',
    shortEn: 'Biodata',
  },
  'wedding-invitation': {
    mr: 'मराठी लग्नपत्रिका मेकर',
    en: 'Marathi Wedding Invitation Maker',
    shortMr: 'लग्नपत्रिका',
    shortEn: 'Wedding Card',
  },
  'job-resume-maker': {
    mr: 'नोकरी रेझ्युमे मेकर (CV)',
    en: 'Job Resume Maker (CV)',
    shortMr: 'नोकरी रेझ्युमे',
    shortEn: 'Resume CV',
  },
  'visiting-card-maker': {
    mr: 'व्हिजिटिंग कार्ड मेकर',
    en: 'Visiting Card Maker',
    shortMr: 'व्हिजिटिंग कार्ड',
    shortEn: 'Visiting Card',
  },
};

export const MAKER_FORMAT_LABELS: Record<MakerDownloadFormat, { mr: string; en: string }> = {
  pdf: { mr: 'HD PDF', en: 'HD PDF' },
  jpg: { mr: 'HD JPG', en: 'HD JPG' },
  png: { mr: 'HD PNG', en: 'HD PNG' },
  whatsapp: { mr: 'WhatsApp शेअर', en: 'WhatsApp Share' },
  print: { mr: 'A4 प्रिंट', en: 'A4 Print' },
};

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

export function normalizeDigits(input: string): string {
  return String(input || '')
    .split('')
    .map((ch) => {
      const idx = DEVANAGARI_DIGITS.indexOf(ch);
      return idx >= 0 ? String(idx) : ch;
    })
    .join('');
}

export function normalizePhoneNumber(input: string): string {
  const digits = normalizeDigits(input).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(0, 10);
}

export function normalizeUtrReference(input: string): string {
  return normalizeDigits(input)
    .trim()
    .replace(/\s+/g, '')
    .slice(0, 80);
}

export function isOwnerFreeEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined
): boolean {
  if (!emailVerified || !email) return false;
  return email.trim().toLowerCase() === OWNER_FREE_EMAIL.toLowerCase();
}

export function canDownloadDirectly(params: {
  isAdmin: boolean;
  hasApprovedUnconsumedPayment: boolean;
}): boolean {
  return Boolean(params.isAdmin || params.hasApprovedUnconsumedPayment);
}

export function buildMakerUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  toolId: PaidMakerToolId;
  format: MakerDownloadFormat;
  amount?: number;
}): string {
  const cleanUpi = params.upiId.trim();
  if (!cleanUpi || !cleanUpi.includes('@')) {
    throw new Error('Valid shop UPI ID is required.');
  }
  const payee = (params.payeeName.trim() || 'CSC King').slice(0, 80);
  const amount =
    typeof params.amount === 'number' && Number.isFinite(params.amount) && params.amount > 0
      ? params.amount
      : MAKER_DOWNLOAD_PRICE_INR;
  const note = `CSC King ${MAKER_TOOL_LABELS[params.toolId].shortEn} ${params.format.toUpperCase()}`.slice(
    0,
    60
  );
  const pa = encodeURIComponent(cleanUpi);
  const pn = encodeURIComponent(payee);
  const am = amount.toFixed(2);
  const tn = encodeURIComponent(note);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export interface ValidatedUtrSubmission {
  valid: boolean;
  payerName: string;
  payerPhone: string;
  upiTransactionRef: string;
  errorMr?: string;
  errorEn?: string;
}

export function validateUtrSubmission(input: {
  payerName: string;
  payerPhone: string;
  upiTransactionRef: string;
}): ValidatedUtrSubmission {
  const payerName = input.payerName.trim().slice(0, 100);
  const payerPhone = normalizePhoneNumber(input.payerPhone);
  const upiTransactionRef = normalizeUtrReference(input.upiTransactionRef);

  if (payerName.length < 2) {
    return {
      valid: false,
      payerName,
      payerPhone,
      upiTransactionRef,
      errorMr: 'कृपया तुमचे पूर्ण नाव टाका (किमान २ अक्षरे).',
      errorEn: 'Please enter your full name (at least 2 characters).',
    };
  }

  if (!/^[0-9]{10}$/.test(payerPhone)) {
    return {
      valid: false,
      payerName,
      payerPhone,
      upiTransactionRef,
      errorMr: 'कृपया वैध १०-अंकी मोबाईल क्रमांक टाका.',
      errorEn: 'Please enter a valid 10-digit mobile number.',
    };
  }

  if (!/^[A-Za-z0-9\-_]{6,80}$/.test(upiTransactionRef)) {
    return {
      valid: false,
      payerName,
      payerPhone,
      upiTransactionRef,
      errorMr: 'कृपया वैध UPI Transaction / UTR क्रमांक टाका (किमान ६ अक्षरे/अंक).',
      errorEn: 'Please enter a valid UPI Transaction / UTR reference (6–80 alphanumeric chars).',
    };
  }

  return {
    valid: true,
    payerName,
    payerPhone,
    upiTransactionRef,
  };
}
