import {
  collection,
  doc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../printHub/firebase';
import {
  checkAdminRoleDoc,
  fetchPublicPrintHubConfig,
  timestampToIso,
  writeActivityLog,
} from '../printHub/service';
import { DEFAULT_PRINT_HUB_SETTINGS } from '../printHub/pricing';
import {
  MAKER_DOWNLOAD_PRICE_INR,
  type MakerDownloadFormat,
  type MakerPaymentStatus,
  type PaidMakerToolId,
  validateUtrSubmission,
} from '../utils/makerDownloadGate';

export interface MakerDownloadPaymentRecord {
  id: string;
  toolId: PaidMakerToolId;
  format: MakerDownloadFormat;
  amount: number;
  status: MakerPaymentStatus;
  ownerUid: string;
  payerEmail?: string;
  payerName: string;
  payerPhone: string;
  upiTransactionRef: string;
  note?: string;
  consumed: boolean;
  verifiedByEmail?: string;
  verifiedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ShopUpiInfo {
  upiId: string;
  upiPayeeName: string;
  shopNameMr: string;
  shopNameEn: string;
  contactPhone: string;
}

function normalizeMakerPaymentDoc(
  id: string,
  data: Record<string, unknown>
): MakerDownloadPaymentRecord {
  return {
    id,
    toolId: (data.toolId as PaidMakerToolId) || 'biodata-maker',
    format: (data.format as MakerDownloadFormat) || 'pdf',
    amount: Number(data.amount) || MAKER_DOWNLOAD_PRICE_INR,
    status: (data.status as MakerPaymentStatus) || 'pending_verification',
    ownerUid: String(data.ownerUid || ''),
    payerEmail: typeof data.payerEmail === 'string' ? data.payerEmail : undefined,
    payerName: String(data.payerName || ''),
    payerPhone: String(data.payerPhone || ''),
    upiTransactionRef: String(data.upiTransactionRef || ''),
    note: typeof data.note === 'string' ? data.note : undefined,
    consumed: Boolean(data.consumed),
    verifiedByEmail: typeof data.verifiedByEmail === 'string' ? data.verifiedByEmail : undefined,
    verifiedAt: data.verifiedAt ? timestampToIso(data.verifiedAt) : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function signInWithGoogleForMaker(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutMakerUser(): Promise<void> {
  await signOut(auth);
}

export async function checkIsMakerOwnerOrAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  return checkAdminRoleDoc(user);
}

export async function fetchShopUpiInfo(): Promise<ShopUpiInfo> {
  try {
    const { settings } = await fetchPublicPrintHubConfig();
    return {
      upiId: settings.upiId || DEFAULT_PRINT_HUB_SETTINGS.upiId,
      upiPayeeName: settings.upiPayeeName || DEFAULT_PRINT_HUB_SETTINGS.upiPayeeName,
      shopNameMr: settings.shopNameMr || DEFAULT_PRINT_HUB_SETTINGS.shopNameMr,
      shopNameEn: settings.shopNameEn || DEFAULT_PRINT_HUB_SETTINGS.shopNameEn,
      contactPhone: settings.contactPhone || DEFAULT_PRINT_HUB_SETTINGS.contactPhone,
    };
  } catch {
    return {
      upiId: DEFAULT_PRINT_HUB_SETTINGS.upiId,
      upiPayeeName: DEFAULT_PRINT_HUB_SETTINGS.upiPayeeName,
      shopNameMr: DEFAULT_PRINT_HUB_SETTINGS.shopNameMr,
      shopNameEn: DEFAULT_PRINT_HUB_SETTINGS.shopNameEn,
      contactPhone: DEFAULT_PRINT_HUB_SETTINGS.contactPhone,
    };
  }
}

export async function fetchMyMakerPayments(
  uid: string,
  toolId: PaidMakerToolId
): Promise<MakerDownloadPaymentRecord[]> {
  if (!uid) return [];
  try {
    const q = query(
      collection(db, 'makerDownloadPayments'),
      where('ownerUid', '==', uid),
      where('toolId', '==', toolId),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeMakerPaymentDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'makerDownloadPayments');
  }
}

export function subscribeMyMakerPayments(
  uid: string,
  toolId: PaidMakerToolId,
  onChange: (records: MakerDownloadPaymentRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'makerDownloadPayments'),
    where('ownerUid', '==', uid),
    where('toolId', '==', toolId),
    limit(20)
  );
  return onSnapshot(
    q,
    (snap) => {
      const records = snap.docs
        .map((d) => normalizeMakerPaymentDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onChange(records);
    },
    (err) => {
      onError?.(err);
    }
  );
}

export async function submitMakerPaymentRequest(params: {
  toolId: PaidMakerToolId;
  format: MakerDownloadFormat;
  payerName: string;
  payerPhone: string;
  upiTransactionRef: string;
}): Promise<MakerDownloadPaymentRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('कृपया प्रथम Google खात्याने लॉगिन करा.');
  }

  const check = validateUtrSubmission({
    payerName: params.payerName,
    payerPhone: params.payerPhone,
    upiTransactionRef: params.upiTransactionRef,
  });
  if (!check.valid) {
    throw new Error(check.errorMr || check.errorEn || 'Invalid payment reference.');
  }

  const paymentId = `mpay_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const ref = doc(db, 'makerDownloadPayments', paymentId);
  const payload = {
    toolId: params.toolId,
    format: params.format,
    amount: MAKER_DOWNLOAD_PRICE_INR,
    status: 'pending_verification',
    ownerUid: user.uid,
    payerEmail: (user.email || '').slice(0, 160),
    payerName: check.payerName,
    payerPhone: check.payerPhone,
    upiTransactionRef: check.upiTransactionRef,
    note: '',
    consumed: false,
    verifiedByEmail: '',
    verifiedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `makerDownloadPayments/${paymentId}`);
  }

  const nowIso = new Date().toISOString();
  return {
    id: paymentId,
    toolId: params.toolId,
    format: params.format,
    amount: MAKER_DOWNLOAD_PRICE_INR,
    status: 'pending_verification',
    ownerUid: user.uid,
    payerEmail: user.email || '',
    payerName: check.payerName,
    payerPhone: check.payerPhone,
    upiTransactionRef: check.upiTransactionRef,
    note: '',
    consumed: false,
    verifiedByEmail: '',
    verifiedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export async function markMakerPaymentConsumed(paymentId: string): Promise<void> {
  const ref = doc(db, 'makerDownloadPayments', paymentId);
  try {
    await updateDoc(ref, {
      consumed: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `makerDownloadPayments/${paymentId}`);
  }
}

export async function adminFetchMakerDownloadPayments(
  maxRows = 60
): Promise<MakerDownloadPaymentRecord[]> {
  try {
    const q = query(collection(db, 'makerDownloadPayments'), limit(maxRows));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeMakerPaymentDoc(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'makerDownloadPayments');
  }
}

export async function adminUpdateMakerPaymentStatus(params: {
  payment: MakerDownloadPaymentRecord;
  status: 'paid' | 'rejected';
  note?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('Admin sign-in required.');
  }

  const ref = doc(db, 'makerDownloadPayments', params.payment.id);
  const note = (params.note ?? params.payment.note ?? '').trim().slice(0, 300);

  try {
    await updateDoc(ref, {
      status: params.status,
      verifiedByEmail: user.email.slice(0, 160),
      verifiedAt: params.status === 'paid' ? serverTimestamp() : null,
      note,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `makerDownloadPayments/${params.payment.id}`
    );
  }

  try {
    await writeActivityLog({
      action: params.status === 'paid' ? 'maker_payment_paid' : 'maker_payment_rejected',
      entityType: 'payment',
      entityId: params.payment.id,
      summary: `₹2 ${params.payment.toolId} (${params.payment.format}) ${params.status} — ${params.payment.payerName} (${params.payment.upiTransactionRef})`,
    });
  } catch {
    // Do not block approval UX if audit log write fails transiently
  }
}
