export type PaperSize = 'A4' | 'Legal';
export type ColorMode = 'bw' | 'color';
export type PrintSide = 'single' | 'double';
export type PageSelectionMode = 'all' | 'custom';

export type OrderStatus = 'pending' | 'accepted' | 'printing' | 'completed' | 'cancelled';
export type OrderPriority = 'normal' | 'urgent';
export type PaymentMethod = 'cash' | 'upi' | 'mixed';
export type PaymentStatus = 'unpaid' | 'partial' | 'pending_verification' | 'paid';

export interface PrintHubPricingConfig {
  a4BwSingle: number;
  a4BwDouble: number;
  a4ColorSingle: number;
  a4ColorDouble: number;
  a3BwSingle: number;
  a3BwDouble: number;
  a3ColorSingle: number;
  a3ColorDouble: number;
  legalBwSingle: number;
  legalBwDouble: number;
  legalColorSingle: number;
  legalColorDouble: number;
  letterBwSingle: number;
  letterBwDouble: number;
  letterColorSingle: number;
  letterColorDouble: number;
  minimumOrderCharge: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface PrintHubShopSettings {
  shopNameMr: string;
  shopNameEn: string;
  upiId: string;
  upiPayeeName: string;
  contactPhone: string;
  addressMr: string;
  addressEn: string;
  qrTargetUrl: string;
  acceptingOrders: boolean;
  maxFileSizeMb: number;
  maxFilesPerOrder: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface PrintFileSettings {
  colorMode: ColorMode;
  paperSize: PaperSize;
  printSide: PrintSide;
  copies: number;
  pageSelection: PageSelectionMode;
  customPageRange: string;
}

export interface PrintOrderFileRecord {
  fileId: string;
  originalName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  totalPages: number;
  selectedPages: number;
  storagePath: string;
  colorMode: ColorMode;
  paperSize: PaperSize;
  printSide: PrintSide;
  copies: number;
  pageSelection: PageSelectionMode;
  customPageRange: string;
  ratePerPage: number;
  billableSheets: number;
  lineTotal: number;
}

export interface PrintHistoryEntry {
  timestamp: string;
  action: 'accepted' | 'previewed' | 'print_dialog_opened' | 'printing_started' | 'completed' | 'cancelled' | 'downloaded';
  actorEmail: string;
  note?: string;
  fileId?: string;
}

export interface PrintHubOrder {
  id: string;
  orderNumber: string;
  ownerUid: string;
  customerName: string;
  customerPhone: string;
  notes?: string;
  status: OrderStatus;
  priority: OrderPriority;
  files: PrintOrderFileRecord[];
  totalPages: number;
  totalPrintablePages: number;
  bwPages: number;
  colorPages: number;
  subtotal: number;
  minimumChargeApplied: boolean;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  upiTransactionRef?: string;
  pricingSnapshot: PrintHubPricingConfig;
  quoteSignature?: string;
  printHistory: PrintHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
  syncedToFirestore?: boolean;
}

export interface PrintHubCustomer {
  id: string;
  ownerUid: string;
  name: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderNumber?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrintHubPayment {
  id: string;
  orderId: string;
  orderNumber: string;
  ownerUid: string;
  customerName: string;
  customerPhone: string;
  method: 'cash' | 'upi';
  amount: number;
  status: 'pending_verification' | 'verified' | 'paid' | 'rejected';
  upiTransactionRef?: string;
  note?: string;
  recordedByEmail?: string;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string | null;
}

export interface PrintHubActivityLog {
  id: string;
  action: string;
  entityType: 'order' | 'payment' | 'pricing' | 'settings' | 'customer' | 'admin';
  entityId: string;
  actorUid: string;
  actorEmail: string;
  summary: string;
  createdAt: string;
}

export interface DraftUploadFile {
  localId: string;
  file: File;
  previewUrl: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  totalPages: number;
  pageCountReady: boolean;
  pageCountError?: string;
  uploadProgress: number;
  uploadedFileId?: string;
  storagePath?: string;
  settings: PrintFileSettings;
}

export interface OrderDraftContextData {
  draftOrderId: string;
  files: DraftUploadFile[];
  customerName: string;
  customerPhone: string;
  notes: string;
  preferredPaymentMethod: 'cash' | 'upi';
  upiTransactionRef: string;
}
