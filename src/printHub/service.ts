import {
  collection,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from './firebase';
import {
  DEFAULT_PRINT_HUB_PRICING,
  DEFAULT_PRINT_HUB_SETTINGS,
  sanitizePricingConfig,
} from './pricing';
import type {
  OrderPriority,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PrintHistoryEntry,
  PrintHubActivityLog,
  PrintHubOrder,
  PrintHubPayment,
  PrintHubPricingConfig,
  PrintHubShopSettings,
  PrintOrderFileRecord,
} from './types';

export function timestampToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function isUserPrintHubAdmin(user: User | null, adminDocExists = false): boolean {
  if (!user || !user.email || !user.emailVerified) return false;
  if (user.email.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) return true;
  return adminDocExists;
}

export async function checkAdminRoleDoc(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email?.toLowerCase() === PRIMARY_ADMIN_EMAIL.toLowerCase()) return true;
  try {
    const snap = await getDoc(doc(db, 'printHubAdmins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

export async function fetchPublicPrintHubConfig(): Promise<{
  pricing: PrintHubPricingConfig;
  settings: PrintHubShopSettings;
}> {
  let pricing: PrintHubPricingConfig = { ...DEFAULT_PRINT_HUB_PRICING };
  let settings: PrintHubShopSettings = { ...DEFAULT_PRINT_HUB_SETTINGS };

  // 1. Try Firestore public config docs first
  try {
    const [pSnap, sSnap] = await Promise.all([
      getDoc(doc(db, 'printHubPricing', 'current')),
      getDoc(doc(db, 'printHubSettings', 'shop')),
    ]);
    if (pSnap.exists()) {
      const d = pSnap.data();
      pricing = sanitizePricingConfig({
        ...d,
        updatedAt: timestampToIso(d.updatedAt),
      } as Partial<PrintHubPricingConfig>);
    }
    if (sSnap.exists()) {
      const s = sSnap.data();
      settings = {
        ...DEFAULT_PRINT_HUB_SETTINGS,
        shopNameMr: String(s.shopNameMr || DEFAULT_PRINT_HUB_SETTINGS.shopNameMr),
        shopNameEn: String(s.shopNameEn || DEFAULT_PRINT_HUB_SETTINGS.shopNameEn),
        upiId: String(s.upiId || DEFAULT_PRINT_HUB_SETTINGS.upiId),
        upiPayeeName: String(s.upiPayeeName || DEFAULT_PRINT_HUB_SETTINGS.upiPayeeName),
        contactPhone: String(s.contactPhone || DEFAULT_PRINT_HUB_SETTINGS.contactPhone),
        addressMr: String(s.addressMr || DEFAULT_PRINT_HUB_SETTINGS.addressMr),
        addressEn: String(s.addressEn || DEFAULT_PRINT_HUB_SETTINGS.addressEn),
        qrTargetUrl: String(s.qrTargetUrl || DEFAULT_PRINT_HUB_SETTINGS.qrTargetUrl),
        acceptingOrders: typeof s.acceptingOrders === 'boolean' ? s.acceptingOrders : true,
        maxFileSizeMb: Number(s.maxFileSizeMb) || 25,
        maxFilesPerOrder: Number(s.maxFilesPerOrder) || 15,
        updatedBy: typeof s.updatedBy === 'string' ? s.updatedBy : undefined,
        updatedAt: timestampToIso(s.updatedAt),
      };
    }
    if (pSnap.exists() && sSnap.exists()) {
      return { pricing, settings };
    }
  } catch {
    // Fall back to server config mirror
  }

  // 2. Fallback to backend public config
  try {
    const resp = await fetch('/api/print-hub/public-config');
    if (resp.ok) {
      const data = (await resp.json()) as {
        pricing?: Partial<PrintHubPricingConfig>;
        settings?: Partial<PrintHubShopSettings>;
      };
      if (data.pricing) pricing = sanitizePricingConfig(data.pricing);
      if (data.settings) settings = { ...DEFAULT_PRINT_HUB_SETTINGS, ...data.settings };
    }
  } catch {
    // Defaults already set
  }

  return { pricing, settings };
}

export interface UploadedFileResponse {
  fileId: string;
  originalName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  verifiedPageCount: number;
  storagePath: string;
  uploadToken: string;
}

/**
 * Uploads a single document privately to the trusted backend with live XHR progress.
 */
export function uploadPrintHubFile(
  draftOrderId: string,
  file: File,
  onProgress?: (percent: number) => void
): Promise<UploadedFileResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/print-hub/files/upload', true);

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((evt.loaded / evt.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as UploadedFileResponse & {
          error?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.fileId) {
          onProgress?.(100);
          resolve(parsed);
        } else {
          reject(new Error(parsed.error || 'File upload failed.'));
        }
      } catch {
        reject(new Error('Unexpected server response during file upload.'));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during file upload.'));
    const formData = new FormData();
    formData.append('orderId', draftOrderId);
    formData.append('file', file);
    xhr.send(formData);
  });
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

/**
 * Writes a validated PrintHubOrder into Firestore atomically with Customer upsert & optional pending UPI payment.
 */
export async function commitOrderToFirestoreTransaction(
  order: PrintHubOrder,
  actorUid: string
): Promise<void> {
  const orderRef = doc(db, 'printHubOrders', order.id);
  const customerRef = doc(db, 'printHubCustomers', order.customerPhone);

  try {
    await runTransaction(db, async (tx) => {
      const existingOrder = await tx.get(orderRef);
      if (existingOrder.exists()) return;

      const existingCust = await tx.get(customerRef);

      const cleanOrderDoc = stripUndefined({
        orderNumber: order.orderNumber,
        ownerUid: actorUid,
        customerName: order.customerName.slice(0, 100),
        customerPhone: order.customerPhone,
        notes: (order.notes || '').slice(0, 500),
        status: order.status,
        priority: order.priority,
        files: order.files.slice(0, 20),
        totalPages: order.totalPages,
        totalPrintablePages: order.totalPrintablePages,
        bwPages: order.bwPages,
        colorPages: order.colorPages,
        subtotal: order.subtotal,
        minimumChargeApplied: order.minimumChargeApplied,
        totalAmount: order.totalAmount,
        amountPaid: order.amountPaid,
        balanceDue: order.balanceDue,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        upiTransactionRef: order.upiTransactionRef ? order.upiTransactionRef.slice(0, 80) : '',
        pricingSnapshot: stripUndefined({
          a4BwSingle: order.pricingSnapshot.a4BwSingle,
          a4BwDouble: order.pricingSnapshot.a4BwDouble,
          a4ColorSingle: order.pricingSnapshot.a4ColorSingle,
          a4ColorDouble: order.pricingSnapshot.a4ColorDouble,
          a3BwSingle: order.pricingSnapshot.a3BwSingle,
          a3BwDouble: order.pricingSnapshot.a3BwDouble,
          a3ColorSingle: order.pricingSnapshot.a3ColorSingle,
          a3ColorDouble: order.pricingSnapshot.a3ColorDouble,
          legalBwSingle: order.pricingSnapshot.legalBwSingle,
          legalBwDouble: order.pricingSnapshot.legalBwDouble,
          legalColorSingle: order.pricingSnapshot.legalColorSingle,
          legalColorDouble: order.pricingSnapshot.legalColorDouble,
          letterBwSingle: order.pricingSnapshot.letterBwSingle,
          letterBwDouble: order.pricingSnapshot.letterBwDouble,
          letterColorSingle: order.pricingSnapshot.letterColorSingle,
          letterColorDouble: order.pricingSnapshot.letterColorDouble,
          minimumOrderCharge: order.pricingSnapshot.minimumOrderCharge,
        }),
        quoteSignature: order.quoteSignature || '',
        printHistory: order.printHistory.slice(0, 50),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(orderRef, cleanOrderDoc);

      if (existingCust.exists()) {
        const cData = existingCust.data();
        tx.update(customerRef, {
          name: order.customerName.slice(0, 100),
          orderCount: (Number(cData.orderCount) || 0) + 1,
          totalSpent: Math.round(((Number(cData.totalSpent) || 0) + order.totalAmount) * 100) / 100,
          lastOrderNumber: order.orderNumber,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(customerRef, {
          ownerUid: actorUid,
          name: order.customerName.slice(0, 100),
          phone: order.customerPhone,
          orderCount: 1,
          totalSpent: order.totalAmount,
          lastOrderNumber: order.orderNumber,
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      if (order.paymentMethod === 'upi' && order.upiTransactionRef) {
        const payRef = doc(db, 'printHubPayments', `pay_${order.id}_upi`);
        tx.set(payRef, {
          orderId: order.id,
          orderNumber: order.orderNumber,
          ownerUid: actorUid,
          customerName: order.customerName.slice(0, 100),
          customerPhone: order.customerPhone,
          method: 'upi',
          amount: order.totalAmount,
          status: 'pending_verification',
          upiTransactionRef: order.upiTransactionRef.slice(0, 80),
          note: 'Customer submitted UPI reference at checkout — awaiting admin verification',
          recordedByEmail: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `printHubOrders/${order.id}`);
  }
}

export async function createPrintHubOrder(params: {
  draftOrderId: string;
  customerName: string;
  customerPhone: string;
  notes: string;
  paymentMethod: 'cash' | 'upi';
  upiTransactionRef: string;
  files: Array<{
    fileId: string;
    colorMode: PrintOrderFileRecord['colorMode'];
    paperSize: PrintOrderFileRecord['paperSize'];
    printSide: PrintOrderFileRecord['printSide'];
    copies: number;
    pageSelection: PrintOrderFileRecord['pageSelection'];
    customPageRange: string;
  }>;
}): Promise<{ order: PrintHubOrder; trackToken: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const idToken = await currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    } catch {
      // Proceed as guest walk-in order
    }
  }

  const resp = await fetch('/api/print-hub/orders', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });

  const data = (await resp.json()) as { order?: PrintHubOrder; trackToken?: string; error?: string };
  if (!resp.ok || !data.order || !data.trackToken) {
    throw new Error(data.error || 'Could not create print order.');
  }

  // If customer is authenticated with verified Google Auth, also persist atomically to Firestore
  if (currentUser && currentUser.emailVerified) {
    try {
      await commitOrderToFirestoreTransaction(data.order, currentUser.uid);
    } catch (err) {
      // Order is already safely saved on server; admin sync will reconcile if Firestore had a transient issue
      console.warn('Firestore direct customer commit deferred to admin sync:', err);
    }
  }

  return { order: data.order, trackToken: data.trackToken };
}

export async function getAdminBearerToken(): Promise<string> {
  const u = auth.currentUser;
  if (!u) throw new Error('Admin authentication required.');
  return u.getIdToken();
}

export async function writeActivityLog(entry: {
  action: string;
  entityType: PrintHubActivityLog['entityType'];
  entityId: string;
  summary: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `printHubActivityLogs/${logId}`;
  try {
    await setDoc(doc(db, 'printHubActivityLogs', logId), {
      action: entry.action.slice(0, 64),
      entityType: entry.entityType,
      entityId: entry.entityId.slice(0, 128),
      actorUid: user.uid,
      actorEmail: user.email.slice(0, 160),
      summary: entry.summary.slice(0, 300),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function mirrorOrderToServer(order: PrintHubOrder): Promise<void> {
  try {
    const token = await getAdminBearerToken();
    await fetch('/api/print-hub/admin/mirror-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ order }),
    });
  } catch {
    // Non-blocking mirror sync
  }
}

/**
 * Pulls walk-in orders created via Express server and syncs any missing ones into Firestore
 * under the authenticated Admin context so Firestore always remains the unified cloud database.
 */
export async function syncWalkInOrdersToFirestore(): Promise<number> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return 0;
  try {
    const token = await user.getIdToken();
    const resp = await fetch('/api/print-hub/admin/orders', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resp.ok) return 0;
    const data = (await resp.json()) as { orders?: PrintHubOrder[] };
    const serverOrders = data.orders || [];
    let syncedCount = 0;

    for (const ord of serverOrders) {
      if (!ord.id) continue;
      const snap = await getDoc(doc(db, 'printHubOrders', ord.id));
      if (!snap.exists()) {
        await commitOrderToFirestoreTransaction(ord, user.uid);
        await mirrorOrderToServer({ ...ord, syncedToFirestore: true });
        syncedCount += 1;
      } else if (!ord.syncedToFirestore) {
        // Reconcile customer-submitted UPI ref from server tracking into Firestore if pending
        const fsData = snap.data();
        if (
          ord.upiTransactionRef &&
          !fsData.upiTransactionRef &&
          fsData.paymentStatus !== 'paid'
        ) {
          await runTransaction(db, async (tx) => {
            tx.update(doc(db, 'printHubOrders', ord.id), {
              upiTransactionRef: ord.upiTransactionRef,
              paymentMethod: 'upi',
              paymentStatus: 'pending_verification',
              updatedAt: serverTimestamp(),
            });
          });
        }
        await mirrorOrderToServer({ ...ord, syncedToFirestore: true });
      }
    }
    return syncedCount;
  } catch (err) {
    console.warn('Walk-in order sync notice:', err);
    return 0;
  }
}

export async function adminUpdateOrder(
  order: PrintHubOrder,
  updates: {
    status?: OrderStatus;
    priority?: OrderPriority;
    printHistoryEntry?: PrintHistoryEntry;
    notes?: string;
  }
): Promise<PrintHubOrder> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Admin sign-in required.');

  const nextStatus = updates.status ?? order.status;
  const nextPriority = updates.priority ?? order.priority;
  const nextHistory = updates.printHistoryEntry
    ? [...(order.printHistory || []), updates.printHistoryEntry].slice(-50)
    : order.printHistory || [];

  const orderRef = doc(db, 'printHubOrders', order.id);
  const patch: Record<string, unknown> = {
    status: nextStatus,
    priority: nextPriority,
    printHistory: nextHistory,
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.notes === 'string') {
    patch.notes = updates.notes.slice(0, 500);
  }
  if (nextStatus === 'completed' && order.status !== 'completed') {
    patch.completedAt = serverTimestamp();
  }

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(orderRef);
      if (!snap.exists()) {
        throw new Error('Order document does not exist in Firestore.');
      }
      tx.update(orderRef, patch);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `printHubOrders/${order.id}`);
  }

  const nowIso = new Date().toISOString();
  const updatedOrder: PrintHubOrder = {
    ...order,
    status: nextStatus,
    priority: nextPriority,
    printHistory: nextHistory,
    notes: typeof updates.notes === 'string' ? updates.notes : order.notes,
    updatedAt: nowIso,
    completedAt: nextStatus === 'completed' ? nowIso : order.completedAt,
  };

  await mirrorOrderToServer(updatedOrder);
  await writeActivityLog({
    action: updates.printHistoryEntry ? `print_${updates.printHistoryEntry.action}` : `order_${nextStatus}`,
    entityType: 'order',
    entityId: order.id,
    summary: `Order ${order.orderNumber}: status=${nextStatus}, priority=${nextPriority}${updates.printHistoryEntry ? `, action=${updates.printHistoryEntry.action}` : ''}`,
  });

  return updatedOrder;
}

export async function adminRecordPayment(
  order: PrintHubOrder,
  payload: {
    method: 'cash' | 'upi';
    amount: number;
    upiTransactionRef?: string;
    note?: string;
    markVerified: boolean;
  }
): Promise<PrintHubOrder> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Admin sign-in required.');

  const cleanAmount = Math.round(Number(payload.amount) * 100) / 100;
  if (!Number.isFinite(cleanAmount) || cleanAmount <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const paymentId = `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const orderRef = doc(db, 'printHubOrders', order.id);
  const paymentRef = doc(db, 'printHubPayments', paymentId);

  const nextPaid = payload.markVerified
    ? Math.round((order.amountPaid + cleanAmount) * 100) / 100
    : order.amountPaid;
  const nextBalance = Math.max(0, Math.round((order.totalAmount - nextPaid) * 100) / 100);

  let nextPaymentStatus: PaymentStatus = order.paymentStatus;
  if (payload.markVerified) {
    nextPaymentStatus = nextBalance <= 0.01 ? 'paid' : 'partial';
  } else if (payload.method === 'upi') {
    nextPaymentStatus = 'pending_verification';
  }

  let nextMethod: PaymentMethod = payload.method;
  if (order.amountPaid > 0 && order.paymentMethod !== payload.method) {
    nextMethod = 'mixed';
  }

  const cleanUpiRef = (payload.upiTransactionRef || order.upiTransactionRef || '').trim().slice(0, 80);

  try {
    await runTransaction(db, async (tx) => {
      const ordSnap = await tx.get(orderRef);
      if (!ordSnap.exists()) throw new Error('Order not found.');

      tx.set(paymentRef, {
        orderId: order.id,
        orderNumber: order.orderNumber,
        ownerUid: order.ownerUid,
        customerName: order.customerName.slice(0, 100),
        customerPhone: order.customerPhone,
        method: payload.method,
        amount: cleanAmount,
        status: payload.markVerified ? 'paid' : 'pending_verification',
        upiTransactionRef: cleanUpiRef,
        note: (payload.note || '').slice(0, 300),
        recordedByEmail: user.email!.slice(0, 160),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        ...(payload.markVerified ? { verifiedAt: serverTimestamp() } : {}),
      });

      tx.update(orderRef, {
        amountPaid: nextPaid,
        balanceDue: nextBalance,
        paymentMethod: nextMethod,
        paymentStatus: nextPaymentStatus,
        upiTransactionRef: cleanUpiRef,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `printHubPayments/${paymentId}`);
  }

  const nowIso = new Date().toISOString();
  const updatedOrder: PrintHubOrder = {
    ...order,
    amountPaid: nextPaid,
    balanceDue: nextBalance,
    paymentMethod: nextMethod,
    paymentStatus: nextPaymentStatus,
    upiTransactionRef: cleanUpiRef || undefined,
    updatedAt: nowIso,
  };

  await mirrorOrderToServer(updatedOrder);
  await writeActivityLog({
    action: payload.markVerified ? 'payment_verified' : 'payment_recorded_pending',
    entityType: 'payment',
    entityId: paymentId,
    summary: `Order ${order.orderNumber}: ₹${cleanAmount} via ${payload.method.toUpperCase()} (${nextPaymentStatus})${cleanUpiRef ? ` Ref: ${cleanUpiRef}` : ''}`,
  });

  return updatedOrder;
}

export async function adminVerifyExistingPayment(
  payment: PrintHubPayment,
  order: PrintHubOrder,
  upiRefOverride?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Admin sign-in required.');

  const payRef = doc(db, 'printHubPayments', payment.id);
  const ordRef = doc(db, 'printHubOrders', order.id);

  const nextPaid = Math.round((order.amountPaid + payment.amount) * 100) / 100;
  const nextBalance = Math.max(0, Math.round((order.totalAmount - nextPaid) * 100) / 100);
  const nextPayStatus: PaymentStatus = nextBalance <= 0.01 ? 'paid' : 'partial';
  const finalRef = (upiRefOverride || payment.upiTransactionRef || '').trim().slice(0, 80);

  try {
    await runTransaction(db, async (tx) => {
      tx.update(payRef, {
        status: 'paid',
        upiTransactionRef: finalRef,
        recordedByEmail: user.email!.slice(0, 160),
        verifiedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      tx.update(ordRef, {
        amountPaid: nextPaid,
        balanceDue: nextBalance,
        paymentStatus: nextPayStatus,
        upiTransactionRef: finalRef,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `printHubPayments/${payment.id}`);
  }

  await mirrorOrderToServer({
    ...order,
    amountPaid: nextPaid,
    balanceDue: nextBalance,
    paymentStatus: nextPayStatus,
    upiTransactionRef: finalRef || undefined,
    updatedAt: new Date().toISOString(),
  });

  await writeActivityLog({
    action: 'upi_payment_verified',
    entityType: 'payment',
    entityId: payment.id,
    summary: `Verified UPI payment ₹${payment.amount} for ${order.orderNumber}${finalRef ? ` (Ref ${finalRef})` : ''}`,
  });
}

export async function adminSavePricingConfig(pricing: PrintHubPricingConfig): Promise<PrintHubPricingConfig> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Admin sign-in required.');

  const clean = sanitizePricingConfig(pricing);
  const docRef = doc(db, 'printHubPricing', 'current');
  try {
    await setDoc(docRef, {
      a4BwSingle: clean.a4BwSingle,
      a4BwDouble: clean.a4BwDouble,
      a4ColorSingle: clean.a4ColorSingle,
      a4ColorDouble: clean.a4ColorDouble,
      a3BwSingle: clean.a3BwSingle,
      a3BwDouble: clean.a3BwDouble,
      a3ColorSingle: clean.a3ColorSingle,
      a3ColorDouble: clean.a3ColorDouble,
      legalBwSingle: clean.legalBwSingle,
      legalBwDouble: clean.legalBwDouble,
      legalColorSingle: clean.legalColorSingle,
      legalColorDouble: clean.legalColorDouble,
      letterBwSingle: clean.letterBwSingle,
      letterBwDouble: clean.letterBwDouble,
      letterColorSingle: clean.letterColorSingle,
      letterColorDouble: clean.letterColorDouble,
      minimumOrderCharge: clean.minimumOrderCharge,
      updatedBy: user.email.slice(0, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'printHubPricing/current');
  }

  const token = await user.getIdToken();
  await fetch('/api/print-hub/admin/mirror-config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ pricing: clean }),
  });

  await writeActivityLog({
    action: 'pricing_updated',
    entityType: 'pricing',
    entityId: 'current',
    summary: `Updated pricing: A4 B&W ₹${clean.a4BwSingle}/${clean.a4BwDouble}, A4 Color ₹${clean.a4ColorSingle}/${clean.a4ColorDouble}, Min ₹${clean.minimumOrderCharge}`,
  });

  return { ...clean, updatedBy: user.email, updatedAt: new Date().toISOString() };
}

export async function adminSaveShopSettings(settings: PrintHubShopSettings): Promise<PrintHubShopSettings> {
  const user = auth.currentUser;
  if (!user || !user.email) throw new Error('Admin sign-in required.');

  const docRef = doc(db, 'printHubSettings', 'shop');
  const payload = {
    shopNameMr: settings.shopNameMr.trim().slice(0, 140),
    shopNameEn: settings.shopNameEn.trim().slice(0, 140),
    upiId: settings.upiId.trim().slice(0, 100),
    upiPayeeName: settings.upiPayeeName.trim().slice(0, 100),
    contactPhone: settings.contactPhone.trim().slice(0, 20),
    addressMr: (settings.addressMr || '').trim().slice(0, 240),
    addressEn: (settings.addressEn || '').trim().slice(0, 240),
    qrTargetUrl: settings.qrTargetUrl.trim().slice(0, 240),
    acceptingOrders: Boolean(settings.acceptingOrders),
    maxFileSizeMb: Math.max(1, Math.min(50, Math.round(Number(settings.maxFileSizeMb) || 25))),
    maxFilesPerOrder: Math.max(1, Math.min(20, Math.round(Number(settings.maxFilesPerOrder) || 15))),
    updatedBy: user.email.slice(0, 160),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(docRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'printHubSettings/shop');
  }

  const token = await user.getIdToken();
  await fetch('/api/print-hub/admin/mirror-config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ settings: payload }),
  });

  await writeActivityLog({
    action: 'settings_updated',
    entityType: 'settings',
    entityId: 'shop',
    summary: `Updated shop settings (UPI: ${payload.upiId}, Accepting Orders: ${payload.acceptingOrders})`,
  });

  return {
    ...settings,
    ...payload,
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Fetches a private document safely via Authorization Bearer token (Admin/Owner) or OTP Track Token.
 */
export async function fetchPrivateDocumentBlob(
  orderId: string,
  fileId: string,
  options?: { trackToken?: string; download?: boolean }
): Promise<{ blob: Blob; objectUrl: string }> {
  const headers: Record<string, string> = {};
  if (options?.trackToken) {
    headers['X-PrintHub-Track-Token'] = options.trackToken;
  } else if (auth.currentUser) {
    headers.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  }

  const url = `/api/print-hub/files/${encodeURIComponent(orderId)}/${encodeURIComponent(fileId)}${
    options?.download ? '?download=1' : ''
  }`;
  const resp = await fetch(url, { headers });
  if (!resp.ok) {
    let errText = 'Unable to load private document.';
    try {
      const j = (await resp.json()) as { error?: string };
      if (j.error) errText = j.error;
    } catch {
      // keep default
    }
    throw new Error(errText);
  }
  const blob = await resp.blob();
  return { blob, objectUrl: URL.createObjectURL(blob) };
}

export async function requestOrderTrackingOtp(orderNumber: string, phone: string): Promise<{
  sent: boolean;
  deliveryMode: 'sms' | 'preview';
  maskedPhone: string;
  expiresInSec: number;
  previewOtp?: string;
}> {
  const resp = await fetch('/api/print-hub/track/request-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderNumber, phone }),
  });
  const data = (await resp.json()) as {
    sent?: boolean;
    deliveryMode?: 'sms' | 'preview';
    maskedPhone?: string;
    expiresInSec?: number;
    previewOtp?: string;
    error?: string;
  };
  if (!resp.ok || !data.sent) {
    throw new Error(data.error || 'Failed to send tracking OTP.');
  }
  return {
    sent: true,
    deliveryMode: data.deliveryMode || 'preview',
    maskedPhone: data.maskedPhone || '******',
    expiresInSec: data.expiresInSec || 300,
    previewOtp: data.previewOtp,
  };
}

export async function verifyOrderTrackingOtp(
  orderNumber: string,
  phone: string,
  otp: string
): Promise<{ order: PrintHubOrder; trackToken: string }> {
  const resp = await fetch('/api/print-hub/track/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderNumber, phone, otp }),
  });
  const data = (await resp.json()) as {
    order?: PrintHubOrder;
    trackToken?: string;
    error?: string;
  };
  if (!resp.ok || !data.order || !data.trackToken) {
    throw new Error(data.error || 'OTP verification failed.');
  }
  return { order: data.order, trackToken: data.trackToken };
}

export async function refreshTrackedOrder(trackToken: string): Promise<PrintHubOrder> {
  const resp = await fetch('/api/print-hub/track/order', {
    headers: { 'X-PrintHub-Track-Token': trackToken },
  });
  const data = (await resp.json()) as { order?: PrintHubOrder; error?: string };
  if (!resp.ok || !data.order) {
    throw new Error(data.error || 'Unable to refresh order status.');
  }
  return data.order;
}

export async function submitCustomerUpiReference(
  trackToken: string,
  upiTransactionRef: string
): Promise<PrintHubOrder> {
  const resp = await fetch('/api/print-hub/track/submit-upi-ref', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-PrintHub-Track-Token': trackToken,
    },
    body: JSON.stringify({ upiTransactionRef }),
  });
  const data = (await resp.json()) as { order?: PrintHubOrder; error?: string };
  if (!resp.ok || !data.order) {
    throw new Error(data.error || 'Could not submit UPI reference.');
  }
  return data.order;
}

export function normalizeFirestoreOrder(id: string, data: Record<string, unknown>): PrintHubOrder {
  return {
    id,
    orderNumber: String(data.orderNumber || id),
    ownerUid: String(data.ownerUid || ''),
    customerName: String(data.customerName || ''),
    customerPhone: String(data.customerPhone || ''),
    notes: typeof data.notes === 'string' ? data.notes : '',
    status: (data.status as OrderStatus) || 'pending',
    priority: (data.priority as OrderPriority) || 'normal',
    files: Array.isArray(data.files) ? (data.files as PrintOrderFileRecord[]) : [],
    totalPages: Number(data.totalPages) || 0,
    totalPrintablePages: Number(data.totalPrintablePages) || 0,
    bwPages: Number(data.bwPages) || 0,
    colorPages: Number(data.colorPages) || 0,
    subtotal: Number(data.subtotal) || 0,
    minimumChargeApplied: Boolean(data.minimumChargeApplied),
    totalAmount: Number(data.totalAmount) || 0,
    amountPaid: Number(data.amountPaid) || 0,
    balanceDue: Number(data.balanceDue) || 0,
    paymentMethod: (data.paymentMethod as PaymentMethod) || 'cash',
    paymentStatus: (data.paymentStatus as PaymentStatus) || 'unpaid',
    upiTransactionRef: typeof data.upiTransactionRef === 'string' ? data.upiTransactionRef : undefined,
    pricingSnapshot: sanitizePricingConfig((data.pricingSnapshot || {}) as Partial<PrintHubPricingConfig>),
    quoteSignature: typeof data.quoteSignature === 'string' ? data.quoteSignature : undefined,
    printHistory: Array.isArray(data.printHistory) ? (data.printHistory as PrintHistoryEntry[]) : [],
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    completedAt: data.completedAt ? timestampToIso(data.completedAt) : null,
    syncedToFirestore: true,
  };
}

export { collection };
