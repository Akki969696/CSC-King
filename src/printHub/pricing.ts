import type {
  ColorMode,
  PageSelectionMode,
  PaperSize,
  PrintHubPricingConfig,
  PrintHubShopSettings,
  PrintSide,
} from './types';

export const DEFAULT_PRINT_HUB_PRICING: PrintHubPricingConfig = {
  a4BwSingle: 5,
  a4BwDouble: 10,
  a4ColorSingle: 10,
  a4ColorDouble: 20,
  a3BwSingle: 5,
  a3BwDouble: 10,
  a3ColorSingle: 10,
  a3ColorDouble: 20,
  legalBwSingle: 5,
  legalBwDouble: 10,
  legalColorSingle: 10,
  legalColorDouble: 20,
  letterBwSingle: 5,
  letterBwDouble: 10,
  letterColorSingle: 10,
  letterColorDouble: 20,
  minimumOrderCharge: 5,
};

export const DEFAULT_PRINT_HUB_SETTINGS: PrintHubShopSettings = {
  shopNameMr: 'CSC King, रणदिवेवाडी — PRINT HUB',
  shopNameEn: 'CSC King, Randivewadi — PRINT HUB',
  upiId: '8530838781@ybl',
  upiPayeeName: 'CSC King Randivewadi',
  contactPhone: '8530838781',
  addressMr: 'ग्रामपंचायत रणदिवेवाडी, महाराष्ट्र',
  addressEn: 'Gram Panchayat Randivewadi, Maharashtra',
  qrTargetUrl: 'https://aaple-sarkar-seva-kendra-randivewadi.ai.studio/print-hub',
  acceptingOrders: true,
  maxFileSizeMb: 25,
  maxFilesPerOrder: 15,
};

export interface PageRangeResult {
  valid: boolean;
  pages: number[];
  count: number;
  error?: string;
}

/**
 * Parses a custom page range like "1-3, 5, 8-10" against totalPages.
 * Strictly validates bounds and rejects malformed ranges.
 */
export function parseCustomPageRange(
  rangeStr: string,
  totalPages: number,
  mode: PageSelectionMode
): PageRangeResult {
  const safeTotal = Math.max(1, Math.min(5000, Math.floor(Number(totalPages) || 1)));
  if (mode === 'all') {
    const pages: number[] = [];
    for (let i = 1; i <= safeTotal; i++) pages.push(i);
    return { valid: true, pages, count: safeTotal };
  }

  const trimmed = (rangeStr || '').trim();
  if (!trimmed) {
    return {
      valid: false,
      pages: [],
      count: 0,
      error: 'Enter page numbers (e.g. 1-3, 5).',
    };
  }

  const selected = new Set<number>();
  const tokens = trimmed
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  if (tokens.length === 0) {
    return { valid: false, pages: [], count: 0, error: 'Invalid page range.' };
  }

  for (const token of tokens) {
    if (/^\d+$/.test(token)) {
      const p = Number(token);
      if (p < 1 || p > safeTotal) {
        return {
          valid: false,
          pages: [],
          count: 0,
          error: `Page ${p} is out of bounds (1–${safeTotal}).`,
        };
      }
      selected.add(p);
    } else if (/^\d+\s*-\s*\d+$/.test(token)) {
      const [aStr, bStr] = token.split('-').map((s) => s.trim());
      const a = Number(aStr);
      const b = Number(bStr);
      if (a < 1 || b < 1 || a > safeTotal || b > safeTotal || a > b) {
        return {
          valid: false,
          pages: [],
          count: 0,
          error: `Range ${a}-${b} is invalid for a ${safeTotal}-page document.`,
        };
      }
      for (let p = a; p <= b; p++) selected.add(p);
    } else {
      return {
        valid: false,
        pages: [],
        count: 0,
        error: `Invalid format "${token}". Use numbers and hyphens like 1-3, 5.`,
      };
    }
  }

  const pages = Array.from(selected).sort((a, b) => a - b);
  return { valid: pages.length > 0, pages, count: pages.length };
}

/**
 * Returns the configured unit rate for a paper size, color mode, and single/double side.
 * Single-side rate is per single-sided page; double-side rate is per front+back physical sheet (2 pages).
 */
export function getUnitRate(
  pricing: PrintHubPricingConfig,
  paperSize: PaperSize,
  colorMode: ColorMode,
  printSide: PrintSide
): number {
  const isColor = colorMode === 'color';
  const isDouble = printSide === 'double';

  switch (paperSize) {
    case 'Legal':
      if (isColor) return isDouble ? pricing.legalColorDouble : pricing.legalColorSingle;
      return isDouble ? pricing.legalBwDouble : pricing.legalBwSingle;
    case 'A4':
    default:
      if (isColor) return isDouble ? pricing.a4ColorDouble : pricing.a4ColorSingle;
      return isDouble ? pricing.a4BwDouble : pricing.a4BwSingle;
  }
}

export interface FilePricingInput {
  totalPages: number;
  paperSize: PaperSize;
  colorMode: ColorMode;
  printSide: PrintSide;
  copies: number;
  pageSelection: PageSelectionMode;
  customPageRange: string;
}

export interface FilePricingBreakdown {
  valid: boolean;
  error?: string;
  selectedPages: number;
  billableSheets: number;
  printableImpressions: number;
  ratePerPage: number;
  lineTotal: number;
}

export function calculateFilePrice(
  input: FilePricingInput,
  pricing: PrintHubPricingConfig
): FilePricingBreakdown {
  const copies = Math.max(1, Math.min(200, Math.floor(Number(input.copies) || 1)));
  const range = parseCustomPageRange(input.customPageRange, input.totalPages, input.pageSelection);
  if (!range.valid) {
    return {
      valid: false,
      error: range.error,
      selectedPages: 0,
      billableSheets: 0,
      printableImpressions: 0,
      ratePerPage: 0,
      lineTotal: 0,
    };
  }

  const singleRate = getUnitRate(pricing, input.paperSize, input.colorMode, 'single');
  const doubleRate = getUnitRate(pricing, input.paperSize, input.colorMode, 'double');
  const printableImpressions = range.count * copies;
  const billableSheets =
    input.printSide === 'double'
      ? Math.ceil(range.count / 2) * copies
      : range.count * copies;

  let effectiveRate = singleRate;
  let lineTotal = 0;

  if (input.printSide === 'double') {
    const fullDoubleSheets = Math.floor(range.count / 2);
    const trailingSinglePages = range.count % 2;
    const perCopyTotal = fullDoubleSheets * doubleRate + trailingSinglePages * singleRate;
    lineTotal = Math.round(perCopyTotal * copies * 100) / 100;
    effectiveRate = range.count === 1 ? singleRate : doubleRate;
  } else {
    lineTotal = Math.round(printableImpressions * singleRate * 100) / 100;
  }

  return {
    valid: true,
    selectedPages: range.count,
    billableSheets,
    printableImpressions,
    ratePerPage: effectiveRate,
    lineTotal,
  };
}

export interface OrderPricingSummary {
  valid: boolean;
  errors: string[];
  fileBreakdowns: FilePricingBreakdown[];
  totalPages: number;
  totalPrintablePages: number;
  bwPages: number;
  colorPages: number;
  subtotal: number;
  minimumChargeApplied: boolean;
  totalAmount: number;
}

export function calculateOrderPrice(
  files: FilePricingInput[],
  pricing: PrintHubPricingConfig
): OrderPricingSummary {
  if (!Array.isArray(files) || files.length === 0) {
    return {
      valid: false,
      errors: ['At least one file is required.'],
      fileBreakdowns: [],
      totalPages: 0,
      totalPrintablePages: 0,
      bwPages: 0,
      colorPages: 0,
      subtotal: 0,
      minimumChargeApplied: false,
      totalAmount: 0,
    };
  }

  const errors: string[] = [];
  const fileBreakdowns: FilePricingBreakdown[] = [];
  let totalPages = 0;
  let totalPrintablePages = 0;
  let bwPages = 0;
  let colorPages = 0;
  let subtotal = 0;

  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const br = calculateFilePrice(f, pricing);
    fileBreakdowns.push(br);
    if (!br.valid) {
      errors.push(`File #${i + 1}: ${br.error || 'Invalid print settings'}`);
    } else {
      totalPages += Math.max(1, Math.floor(Number(f.totalPages) || 1));
      totalPrintablePages += br.printableImpressions;
      if (f.colorMode === 'color') {
        colorPages += br.printableImpressions;
      } else {
        bwPages += br.printableImpressions;
      }
      subtotal += br.lineTotal;
    }
  }

  subtotal = Math.round(subtotal * 100) / 100;
  const minCharge = Math.max(0, Number(pricing.minimumOrderCharge) || 0);
  const minimumChargeApplied = subtotal > 0 && subtotal < minCharge;
  const totalAmount = Math.round((minimumChargeApplied ? minCharge : subtotal) * 100) / 100;

  return {
    valid: errors.length === 0,
    errors,
    fileBreakdowns,
    totalPages,
    totalPrintablePages,
    bwPages,
    colorPages,
    subtotal,
    minimumChargeApplied,
    totalAmount,
  };
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  orderNumber: string;
}): string {
  const pa = encodeURIComponent(params.upiId.trim());
  const pn = encodeURIComponent(params.payeeName.trim());
  const am = params.amount.toFixed(2);
  const tn = encodeURIComponent(`PRINT HUB Order ${params.orderNumber}`);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function sanitizePricingConfig(raw: Partial<PrintHubPricingConfig>): PrintHubPricingConfig {
  const num = (val: unknown, fallback: number): number => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 0 || n > 10000) return fallback;
    return Math.round(n * 100) / 100;
  };
  return {
    a4BwSingle: num(raw.a4BwSingle, DEFAULT_PRINT_HUB_PRICING.a4BwSingle),
    a4BwDouble: num(raw.a4BwDouble, DEFAULT_PRINT_HUB_PRICING.a4BwDouble),
    a4ColorSingle: num(raw.a4ColorSingle, DEFAULT_PRINT_HUB_PRICING.a4ColorSingle),
    a4ColorDouble: num(raw.a4ColorDouble, DEFAULT_PRINT_HUB_PRICING.a4ColorDouble),
    a3BwSingle: num(raw.a3BwSingle, DEFAULT_PRINT_HUB_PRICING.a3BwSingle),
    a3BwDouble: num(raw.a3BwDouble, DEFAULT_PRINT_HUB_PRICING.a3BwDouble),
    a3ColorSingle: num(raw.a3ColorSingle, DEFAULT_PRINT_HUB_PRICING.a3ColorSingle),
    a3ColorDouble: num(raw.a3ColorDouble, DEFAULT_PRINT_HUB_PRICING.a3ColorDouble),
    legalBwSingle: num(raw.legalBwSingle, DEFAULT_PRINT_HUB_PRICING.legalBwSingle),
    legalBwDouble: num(raw.legalBwDouble, DEFAULT_PRINT_HUB_PRICING.legalBwDouble),
    legalColorSingle: num(raw.legalColorSingle, DEFAULT_PRINT_HUB_PRICING.legalColorSingle),
    legalColorDouble: num(raw.legalColorDouble, DEFAULT_PRINT_HUB_PRICING.legalColorDouble),
    letterBwSingle: num(raw.letterBwSingle, DEFAULT_PRINT_HUB_PRICING.letterBwSingle),
    letterBwDouble: num(raw.letterBwDouble, DEFAULT_PRINT_HUB_PRICING.letterBwDouble),
    letterColorSingle: num(raw.letterColorSingle, DEFAULT_PRINT_HUB_PRICING.letterColorSingle),
    letterColorDouble: num(raw.letterColorDouble, DEFAULT_PRINT_HUB_PRICING.letterColorDouble),
    minimumOrderCharge: num(raw.minimumOrderCharge, DEFAULT_PRINT_HUB_PRICING.minimumOrderCharge),
    updatedBy: typeof raw.updatedBy === 'string' ? raw.updatedBy.slice(0, 160) : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}
