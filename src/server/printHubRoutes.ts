import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response, type Router } from 'express';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import {
  calculateOrderPrice,
  DEFAULT_PRINT_HUB_PRICING,
  DEFAULT_PRINT_HUB_SETTINGS,
  sanitizePricingConfig,
} from '../printHub/pricing.ts';
import type {
  ColorMode,
  PageSelectionMode,
  PaperSize,
  PrintHubOrder,
  PrintHubPricingConfig,
  PrintHubShopSettings,
  PrintOrderFileRecord,
  PrintSide,
} from '../printHub/types.ts';

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

interface StoredFileMeta {
  fileId: string;
  orderId: string;
  originalName: string;
  mimeType: 'application/pdf' | 'image/jpeg' | 'image/png';
  sizeBytes: number;
  verifiedPageCount: number;
  storagePath: string;
  diskPath: string;
  uploadedAt: string;
}

interface PrintHubServerStore {
  pricing: PrintHubPricingConfig;
  settings: PrintHubShopSettings;
  orders: Record<string, PrintHubOrder>;
  files: Record<string, StoredFileMeta>;
}

interface OtpChallenge {
  orderId: string;
  orderNumber: string;
  phone: string;
  salt: string;
  hashHex: string;
  expiresAt: number;
  attempts: number;
}

const PRIMARY_ADMIN_EMAIL = 'akshayas04041998@gmail.com';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_\-]{4,80}$/;
const PHONE_REGEX = /^[0-9]{10}$/;
const ALLOWED_PAPER_SIZES = new Set<PaperSize>(['A4', 'Legal']);
const ALLOWED_COLOR_MODES = new Set<ColorMode>(['bw', 'color']);
const ALLOWED_PRINT_SIDES = new Set<PrintSide>(['single', 'double']);
const ALLOWED_PAGE_MODES = new Set<PageSelectionMode>(['all', 'custom']);

// Runtime HMAC signing secret (env-configured or random per boot; never hardcoded)
const SIGNING_SECRET =
  process.env.PRINT_HUB_SIGNING_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

function getAllowedAdminEmails(): Set<string> {
  const set = new Set<string>([PRIMARY_ADMIN_EMAIL.toLowerCase()]);
  const extra = process.env.PRINT_HUB_ADMIN_EMAILS || '';
  for (const raw of extra.split(',')) {
    const email = raw.trim().toLowerCase();
    if (email && email.includes('@')) set.add(email);
  }
  return set;
}

function loadFirebaseApiKey(rootDir: string): string {
  try {
    const cfgPath = path.resolve(rootDir, 'firebase-applet-config.json');
    const raw = fs.readFileSync(cfgPath, 'utf-8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    return parsed.apiKey?.trim() || '';
  } catch {
    return '';
  }
}

function detectMimeFromMagicBytes(buf: Buffer): 'application/pdf' | 'image/jpeg' | 'image/png' | null {
  if (buf.length < 8) return null;
  // %PDF-
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d) {
    return 'application/pdf';
  }
  // JPEG FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  return null;
}

function signPayload(payload: string): string {
  return crypto.createHmac('sha256', SIGNING_SECRET).update(payload).digest('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  try {
    const ab = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    if (ab.length !== bb.length || ab.length === 0) return false;
    return crypto.timingSafeEqual(ab, bb);
  } catch {
    return false;
  }
}

function createSignedTrackToken(data: { orderId: string; orderNumber: string; phone: string }): string {
  const exp = Date.now() + 30 * 60 * 1000;
  const body = Buffer.from(JSON.stringify({ ...data, exp })).toString('base64url');
  const sig = signPayload(`track:${body}`);
  return `${body}.${sig}`;
}

function verifySignedTrackToken(
  token: string
): { orderId: string; orderNumber: string; phone: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = signPayload(`track:${body}`);
  if (!safeEqualHex(sig, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8')) as {
      orderId?: string;
      orderNumber?: string;
      phone?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.orderId || !parsed.orderNumber || !parsed.phone) return null;
    return {
      orderId: parsed.orderId,
      orderNumber: parsed.orderNumber,
      phone: parsed.phone,
    };
  } catch {
    return null;
  }
}

function sanitizeFilename(name: string): string {
  const base = path.basename(name || 'document').replace(/[^a-zA-Z0-9._\-\s]/g, '_');
  return base.slice(0, 120) || 'document';
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const code = crypto.randomBytes(3).toString('hex').toUpperCase().slice(0, 5);
  return `PH-${y}${m}${d}-${code}`;
}

export function createPrintHubRouter(rootDir: string): Router {
  const router = express.Router();
  const firebaseApiKey = loadFirebaseApiKey(rootDir);

  const privateRoot = path.resolve(rootDir, 'private-uploads');
  const ordersStorageRoot = path.resolve(privateRoot, 'printHub', 'orders');
  const storeFilePath = path.resolve(privateRoot, 'printHub', 'store.json');

  fs.mkdirSync(ordersStorageRoot, { recursive: true });

  // Load or initialize persistent server mirror store
  let store: PrintHubServerStore = {
    pricing: { ...DEFAULT_PRINT_HUB_PRICING },
    settings: { ...DEFAULT_PRINT_HUB_SETTINGS },
    orders: {},
    files: {},
  };

  try {
    if (fs.existsSync(storeFilePath)) {
      const parsed = JSON.parse(fs.readFileSync(storeFilePath, 'utf-8')) as Partial<PrintHubServerStore>;
      store = {
        pricing: sanitizePricingConfig(parsed.pricing || DEFAULT_PRINT_HUB_PRICING),
        settings: { ...DEFAULT_PRINT_HUB_SETTINGS, ...(parsed.settings || {}) },
        orders: parsed.orders && typeof parsed.orders === 'object' ? parsed.orders : {},
        files: parsed.files && typeof parsed.files === 'object' ? parsed.files : {},
      };
    }
  } catch {
    // Keep clean defaults if store file is missing or unreadable
  }

  function persistStore() {
    try {
      fs.mkdirSync(path.dirname(storeFilePath), { recursive: true });
      const tmp = `${storeFilePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf-8');
      fs.renameSync(tmp, storeFilePath);
    } catch (err) {
      console.error('Failed to persist PRINT HUB server store:', err);
    }
  }

  // In-memory rate limits & OTP challenges
  const otpChallenges = new Map<string, OtpChallenge>();
  const otpRateLog = new Map<string, number[]>();
  const uploadRateLog = new Map<string, number[]>();

  function checkRateLimit(bucket: Map<string, number[]>, key: string, max: number, windowMs: number): boolean {
    const now = Date.now();
    const list = (bucket.get(key) || []).filter((t) => now - t < windowMs);
    if (list.length >= max) return false;
    list.push(now);
    bucket.set(key, list);
    return true;
  }

  async function verifyFirebaseToken(
    req: Request
  ): Promise<{ uid: string; email: string; emailVerified: boolean; isAdmin: boolean } | null> {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    const idToken = authHeader.slice(7).trim();
    if (!idToken || !firebaseApiKey) return null;

    try {
      const resp = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseApiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken }),
        }
      );
      if (!resp.ok) return null;
      const data = (await resp.json()) as {
        users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
      };
      const user = data.users?.[0];
      if (!user?.localId || !user.email) return null;
      const email = user.email.toLowerCase();
      const emailVerified = Boolean(user.emailVerified);
      const isAdmin = emailVerified && getAllowedAdminEmails().has(email);
      return { uid: user.localId, email, emailVerified, isAdmin };
    } catch {
      return null;
    }
  }

  async function requireAdmin(
    req: Request,
    res: Response
  ): Promise<{ uid: string; email: string } | null> {
    const verified = await verifyFirebaseToken(req);
    if (!verified || !verified.isAdmin) {
      res.status(403).json({ error: 'Authorized PRINT HUB admin sign-in is required.' });
      return null;
    }
    return { uid: verified.uid, email: verified.email };
  }

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 25 * 1024 * 1024, // 25 MB hard cap
      files: 1,
    },
  });

  // ---------------------------------------------------------------------------
  // 1. PUBLIC NON-SECRET CONFIG (Pricing + Shop Info + UPI ID)
  // ---------------------------------------------------------------------------
  router.get('/public-config', (_req, res) => {
    res.json({
      pricing: store.pricing,
      settings: store.settings,
    });
  });

  // ---------------------------------------------------------------------------
  // 2. PRIVATE FILE UPLOAD WITH MAGIC-BYTE VALIDATION & PDF PAGE COUNTING
  // ---------------------------------------------------------------------------
  router.post('/files/upload', (req, res) => {
    const ipKey = req.ip || 'unknown';
    if (!checkRateLimit(uploadRateLog, ipKey, 40, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many file uploads. Please wait a few minutes.' });
    }

    upload.single('file')(req, res, async (multerErr: unknown) => {
      if (multerErr) {
        const msg = multerErr instanceof Error ? multerErr.message : 'File upload failed.';
        return res.status(400).json({ error: msg });
      }

      try {
        const file = req.file;
        const rawOrderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';

        if (!file || !file.buffer || file.buffer.length === 0) {
          return res.status(400).json({ error: 'No file provided.' });
        }

        const maxBytes = Math.min(50, Math.max(1, store.settings.maxFileSizeMb || 25)) * 1024 * 1024;
        if (file.size > maxBytes) {
          return res.status(413).json({
            error: `File exceeds maximum allowed size of ${store.settings.maxFileSizeMb || 25} MB.`,
          });
        }

        if (!SAFE_ID_REGEX.test(rawOrderId)) {
          return res.status(400).json({ error: 'Invalid draft order identifier.' });
        }

        const detectedMime = detectMimeFromMagicBytes(file.buffer);
        if (!detectedMime) {
          return res.status(400).json({
            error: 'Unsupported or corrupted file. Only valid PDF, JPG, JPEG, and PNG files are accepted.',
          });
        }

        let verifiedPageCount = 1;
        if (detectedMime === 'application/pdf') {
          try {
            const pdfDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: true });
            verifiedPageCount = Math.max(1, pdfDoc.getPageCount());
          } catch {
            return res.status(400).json({
              error: 'Could not read PDF pages. Please ensure the PDF is not corrupted or password-locked.',
            });
          }
        }

        const ext = detectedMime === 'application/pdf' ? '.pdf' : detectedMime === 'image/png' ? '.png' : '.jpg';
        const fileId = `f_${crypto.randomBytes(8).toString('hex')}`;
        const orderDir = path.resolve(ordersStorageRoot, rawOrderId);
        const diskPath = path.resolve(orderDir, `${fileId}${ext}`);

        // Strict path traversal confinement check
        if (
          !orderDir.startsWith(ordersStorageRoot + path.sep) ||
          !diskPath.startsWith(orderDir + path.sep)
        ) {
          return res.status(400).json({ error: 'Invalid storage path.' });
        }

        fs.mkdirSync(orderDir, { recursive: true });
        fs.writeFileSync(diskPath, file.buffer);

        const storagePath = `printHub/orders/${rawOrderId}/${fileId}`;
        const safeOriginalName = sanitizeFilename(file.originalname);

        const meta: StoredFileMeta = {
          fileId,
          orderId: rawOrderId,
          originalName: safeOriginalName,
          mimeType: detectedMime,
          sizeBytes: file.size,
          verifiedPageCount,
          storagePath,
          diskPath,
          uploadedAt: new Date().toISOString(),
        };

        store.files[`${rawOrderId}:${fileId}`] = meta;
        persistStore();

        const uploadToken = signPayload(`file:${rawOrderId}:${fileId}:${verifiedPageCount}`);

        return res.json({
          fileId,
          originalName: safeOriginalName,
          mimeType: detectedMime,
          sizeBytes: file.size,
          verifiedPageCount,
          storagePath,
          uploadToken,
        });
      } catch (err) {
        console.error('Upload error:', err);
        return res.status(500).json({ error: 'Failed to store uploaded document securely.' });
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 3. SERVER-SIDE PRICING VALIDATION & CANONICAL ORDER CREATION
  // ---------------------------------------------------------------------------
  router.post('/orders', async (req, res) => {
    try {
      if (!store.settings.acceptingOrders) {
        return res.status(503).json({
          error: 'PRINT HUB is temporarily not accepting new online orders. Please contact the shop counter.',
        });
      }

      const body = req.body as {
        draftOrderId?: unknown;
        customerName?: unknown;
        customerPhone?: unknown;
        notes?: unknown;
        paymentMethod?: unknown;
        upiTransactionRef?: unknown;
        files?: unknown;
      };

      const draftOrderId = typeof body.draftOrderId === 'string' ? body.draftOrderId.trim() : '';
      if (!SAFE_ID_REGEX.test(draftOrderId)) {
        return res.status(400).json({ error: 'Invalid order identifier.' });
      }

      const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
      if (customerName.length < 2 || customerName.length > 100) {
        return res.status(400).json({ error: 'Please enter a valid customer name (2–100 characters).' });
      }

      const customerPhone =
        typeof body.customerPhone === 'string' ? body.customerPhone.replace(/\D/g, '') : '';
      if (!PHONE_REGEX.test(customerPhone)) {
        return res.status(400).json({ error: 'Please enter a valid 10-digit mobile number.' });
      }

      const notes =
        typeof body.notes === 'string' ? body.notes.trim().slice(0, 500) : '';
      const paymentMethod: 'cash' | 'upi' = body.paymentMethod === 'upi' ? 'upi' : 'cash';
      const upiTransactionRef =
        typeof body.upiTransactionRef === 'string'
          ? body.upiTransactionRef.trim().slice(0, 80)
          : '';

      if (!Array.isArray(body.files) || body.files.length === 0) {
        return res.status(400).json({ error: 'Please upload at least one document.' });
      }

      const maxFiles = Math.min(20, Math.max(1, store.settings.maxFilesPerOrder || 15));
      if (body.files.length > maxFiles) {
        return res.status(400).json({ error: `Maximum ${maxFiles} files are allowed per order.` });
      }

      const pricingInputs: Array<{
        meta: StoredFileMeta;
        colorMode: ColorMode;
        paperSize: PaperSize;
        printSide: PrintSide;
        copies: number;
        pageSelection: PageSelectionMode;
        customPageRange: string;
      }> = [];

      for (const rawItem of body.files) {
        if (!rawItem || typeof rawItem !== 'object') {
          return res.status(400).json({ error: 'Invalid file entry in order.' });
        }
        const item = rawItem as Record<string, unknown>;
        const fileId = typeof item.fileId === 'string' ? item.fileId.trim() : '';
        const meta = store.files[`${draftOrderId}:${fileId}`];
        if (!meta) {
          return res.status(400).json({
            error: 'One or more uploaded files could not be verified on the server. Please re-upload.',
          });
        }

        const colorMode = (item.colorMode as ColorMode) || 'bw';
        const paperSize = (item.paperSize as PaperSize) || 'A4';
        const printSide = (item.printSide as PrintSide) || 'single';
        const pageSelection = (item.pageSelection as PageSelectionMode) || 'all';
        const copies = Math.max(1, Math.min(200, Math.floor(Number(item.copies) || 1)));
        const customPageRange =
          typeof item.customPageRange === 'string' ? item.customPageRange.trim().slice(0, 100) : '';

        if (
          !ALLOWED_COLOR_MODES.has(colorMode) ||
          !ALLOWED_PAPER_SIZES.has(paperSize) ||
          !ALLOWED_PRINT_SIDES.has(printSide) ||
          !ALLOWED_PAGE_MODES.has(pageSelection)
        ) {
          return res.status(400).json({ error: 'Invalid print setting parameter.' });
        }

        pricingInputs.push({
          meta,
          colorMode,
          paperSize,
          printSide,
          copies,
          pageSelection,
          customPageRange,
        });
      }

      // Trusted server-side price recalculation using server-verified page counts
      const calc = calculateOrderPrice(
        pricingInputs.map((f) => ({
          totalPages: f.meta.verifiedPageCount,
          paperSize: f.paperSize,
          colorMode: f.colorMode,
          printSide: f.printSide,
          copies: f.copies,
          pageSelection: f.pageSelection,
          customPageRange: f.customPageRange,
        })),
        store.pricing
      );

      if (!calc.valid) {
        return res.status(400).json({ error: calc.errors[0] || 'Invalid printing options.' });
      }

      const verifiedUser = await verifyFirebaseToken(req);
      const ownerUid = verifiedUser?.uid || `guest_${customerPhone}`;
      const nowIso = new Date().toISOString();
      const orderNumber = generateOrderNumber();

      const fileRecords: PrintOrderFileRecord[] = pricingInputs.map((entry, idx) => {
        const br = calc.fileBreakdowns[idx];
        return {
          fileId: entry.meta.fileId,
          originalName: entry.meta.originalName,
          mimeType: entry.meta.mimeType,
          sizeBytes: entry.meta.sizeBytes,
          totalPages: entry.meta.verifiedPageCount,
          selectedPages: br.selectedPages,
          storagePath: entry.meta.storagePath,
          colorMode: entry.colorMode,
          paperSize: entry.paperSize,
          printSide: entry.printSide,
          copies: entry.copies,
          pageSelection: entry.pageSelection,
          customPageRange: entry.customPageRange,
          ratePerPage: br.ratePerPage,
          billableSheets: br.billableSheets,
          lineTotal: br.lineTotal,
        };
      });

      const quoteSignature = signPayload(
        `order:${draftOrderId}:${orderNumber}:${calc.totalAmount}:${calc.totalPrintablePages}`
      );

      const order: PrintHubOrder = {
        id: draftOrderId,
        orderNumber,
        ownerUid,
        customerName,
        customerPhone,
        notes,
        status: 'pending',
        priority: 'normal',
        files: fileRecords,
        totalPages: calc.totalPages,
        totalPrintablePages: calc.totalPrintablePages,
        bwPages: calc.bwPages,
        colorPages: calc.colorPages,
        subtotal: calc.subtotal,
        minimumChargeApplied: calc.minimumChargeApplied,
        totalAmount: calc.totalAmount,
        amountPaid: 0,
        balanceDue: calc.totalAmount,
        paymentMethod,
        // Never mark paid without manual admin verification
        paymentStatus: paymentMethod === 'upi' && upiTransactionRef ? 'pending_verification' : 'unpaid',
        upiTransactionRef: upiTransactionRef || undefined,
        pricingSnapshot: { ...store.pricing },
        quoteSignature,
        printHistory: [],
        createdAt: nowIso,
        updatedAt: nowIso,
        completedAt: null,
        syncedToFirestore: Boolean(verifiedUser?.emailVerified),
      };

      store.orders[draftOrderId] = order;
      persistStore();

      // Issue a 30-minute customer tracking token immediately for the order-success page
      const trackToken = createSignedTrackToken({
        orderId: order.id,
        orderNumber: order.orderNumber,
        phone: order.customerPhone,
      });

      return res.status(201).json({ order, trackToken });
    } catch (err) {
      console.error('Order creation error:', err);
      return res.status(500).json({ error: 'Unable to create print order right now.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 4. SECURE PRIVATE DOCUMENT PREVIEW & DOWNLOAD
  // ---------------------------------------------------------------------------
  router.get('/files/:orderId/:fileId', async (req, res) => {
    try {
      const orderId = String(req.params.orderId || '').trim();
      const fileId = String(req.params.fileId || '').trim();
      if (!SAFE_ID_REGEX.test(orderId) || !SAFE_ID_REGEX.test(fileId)) {
        return res.status(400).json({ error: 'Invalid file reference.' });
      }

      let authorized = false;

      // Path A: Verified Admin or Order Owner via Firebase Auth Bearer token
      const firebaseUser = await verifyFirebaseToken(req);
      if (firebaseUser) {
        if (firebaseUser.isAdmin) {
          authorized = true;
        } else {
          const ord = store.orders[orderId];
          if (ord && ord.ownerUid === firebaseUser.uid) {
            authorized = true;
          }
        }
      }

      // Path B: Verified Customer OTP Tracking Token strictly bound to this orderId
      if (!authorized) {
        const trackHeader = String(req.headers['x-printhub-track-token'] || '').trim();
        if (trackHeader) {
          const verifiedTrack = verifySignedTrackToken(trackHeader);
          if (verifiedTrack && verifiedTrack.orderId === orderId) {
            authorized = true;
          }
        }
      }

      if (!authorized) {
        return res.status(403).json({ error: 'Private document access denied.' });
      }

      const meta = store.files[`${orderId}:${fileId}`];
      if (!meta) {
        return res.status(404).json({ error: 'Document file not found.' });
      }

      const resolvedPath = path.resolve(meta.diskPath);
      if (!resolvedPath.startsWith(ordersStorageRoot + path.sep) || !fs.existsSync(resolvedPath)) {
        return res.status(404).json({ error: 'Document file is no longer available on disk.' });
      }

      const asDownload = req.query.download === '1';
      res.setHeader('Content-Type', meta.mimeType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader(
        'Content-Disposition',
        `${asDownload ? 'attachment' : 'inline'}; filename="${sanitizeFilename(meta.originalName)}"`
      );

      fs.createReadStream(resolvedPath).pipe(res);
    } catch (err) {
      console.error('Private file read error:', err);
      return res.status(500).json({ error: 'Failed to stream private document.' });
    }
  });

  // ---------------------------------------------------------------------------
  // 5. SECURE OTP VERIFICATION FOR CUSTOMER ORDER TRACKING
  // ---------------------------------------------------------------------------
  router.post('/track/request-otp', async (req, res) => {
    try {
      const ipKey = req.ip || 'unknown';
      const orderNumber =
        typeof req.body?.orderNumber === 'string' ? req.body.orderNumber.trim().toUpperCase() : '';
      const phone =
        typeof req.body?.phone === 'string' ? req.body.phone.replace(/\D/g, '') : '';

      if (!orderNumber || !PHONE_REGEX.test(phone)) {
        return res.status(400).json({
          error: 'Please enter both your Order Number and 10-digit registered mobile number.',
        });
      }

      if (!checkRateLimit(otpRateLog, `${ipKey}:${phone}`, 6, 10 * 60 * 1000)) {
        return res.status(429).json({ error: 'Too many OTP requests. Please try again in 10 minutes.' });
      }

      const matchedOrder = Object.values(store.orders).find(
        (o) => o.orderNumber.toUpperCase() === orderNumber && o.customerPhone === phone
      );

      if (!matchedOrder) {
        // Generic non-enumerating error message
        return res.status(404).json({
          error: 'No matching print order found for this Order Number and mobile number.',
        });
      }

      const otpCode = String(crypto.randomInt(100000, 999999));
      const salt = crypto.randomBytes(16).toString('hex');
      const hashHex = crypto.scryptSync(otpCode, salt, 32).toString('hex');

      const challengeKey = `${orderNumber}:${phone}`;
      otpChallenges.set(challengeKey, {
        orderId: matchedOrder.id,
        orderNumber: matchedOrder.orderNumber,
        phone,
        salt,
        hashHex,
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
      });

      return res.json({
        sent: true,
        deliveryMode: 'preview',
        maskedPhone: `******${phone.slice(-4)}`,
        expiresInSec: 300,
        previewOtp: otpCode,
      });
    } catch (err) {
      console.error('OTP request error:', err);
      return res.status(500).json({ error: 'Could not generate tracking OTP.' });
    }
  });

  router.post('/track/verify-otp', (req, res) => {
    try {
      const orderNumber =
        typeof req.body?.orderNumber === 'string' ? req.body.orderNumber.trim().toUpperCase() : '';
      const phone =
        typeof req.body?.phone === 'string' ? req.body.phone.replace(/\D/g, '') : '';
      const otp = typeof req.body?.otp === 'string' ? req.body.otp.replace(/\D/g, '') : '';

      if (!orderNumber || !PHONE_REGEX.test(phone) || otp.length !== 6) {
        return res.status(400).json({ error: 'Please enter a valid 6-digit OTP.' });
      }

      const key = `${orderNumber}:${phone}`;
      const challenge = otpChallenges.get(key);
      if (!challenge) {
        return res.status(400).json({ error: 'OTP expired or not requested. Please request a new OTP.' });
      }

      if (Date.now() > challenge.expiresAt) {
        otpChallenges.delete(key);
        return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
      }

      challenge.attempts += 1;
      if (challenge.attempts > 5) {
        otpChallenges.delete(key);
        return res.status(429).json({ error: 'Too many invalid attempts. Please request a new OTP.' });
      }

      const candidateHash = crypto.scryptSync(otp, challenge.salt, 32).toString('hex');
      if (!safeEqualHex(candidateHash, challenge.hashHex)) {
        return res.status(401).json({ error: 'Incorrect OTP. Please try again.' });
      }

      otpChallenges.delete(key);
      const order = store.orders[challenge.orderId];
      if (!order) {
        return res.status(404).json({ error: 'Order record not found.' });
      }

      const trackToken = createSignedTrackToken({
        orderId: order.id,
        orderNumber: order.orderNumber,
        phone: order.customerPhone,
      });

      return res.json({ order, trackToken });
    } catch (err) {
      console.error('OTP verify error:', err);
      return res.status(500).json({ error: 'OTP verification failed.' });
    }
  });

  router.get('/track/order', (req, res) => {
    const trackHeader = String(req.headers['x-printhub-track-token'] || '').trim();
    if (!trackHeader) {
      return res.status(401).json({ error: 'OTP verification token is required.' });
    }
    const verified = verifySignedTrackToken(trackHeader);
    if (!verified) {
      return res.status(401).json({ error: 'Tracking session expired. Please verify OTP again.' });
    }
    const order = store.orders[verified.orderId];
    if (!order || order.customerPhone !== verified.phone) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    return res.json({ order });
  });

  // Customer submits UPI transaction reference for manual verification (never auto-marks paid!)
  router.post('/track/submit-upi-ref', (req, res) => {
    const trackHeader = String(req.headers['x-printhub-track-token'] || '').trim();
    const verified = verifySignedTrackToken(trackHeader);
    if (!verified) {
      return res.status(401).json({ error: 'Tracking session expired. Please verify OTP again.' });
    }
    const upiRef =
      typeof req.body?.upiTransactionRef === 'string'
        ? req.body.upiTransactionRef.trim().slice(0, 80)
        : '';
    if (upiRef.length < 6) {
      return res.status(400).json({ error: 'Please enter a valid UPI UTR / Transaction Reference ID.' });
    }
    const order = store.orders[verified.orderId];
    if (!order) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.paymentStatus === 'paid') {
      return res.json({ order });
    }
    order.upiTransactionRef = upiRef;
    order.paymentMethod = 'upi';
    order.paymentStatus = 'pending_verification';
    order.updatedAt = new Date().toISOString();
    order.syncedToFirestore = false;
    persistStore();
    return res.json({ order });
  });

  // ---------------------------------------------------------------------------
  // 6. PROTECTED ADMIN SYNC & MIRROR ROUTES (Verified Firebase Admin Only)
  // ---------------------------------------------------------------------------
  router.get('/admin/orders', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const list = Object.values(store.orders).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    return res.json({ orders: list, adminEmail: admin.email });
  });

  router.post('/admin/mirror-order', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    const incomingOrder = req.body?.order as PrintHubOrder | undefined;
    if (!incomingOrder || !SAFE_ID_REGEX.test(incomingOrder.id || '')) {
      return res.status(400).json({ error: 'Invalid order payload.' });
    }
    store.orders[incomingOrder.id] = {
      ...incomingOrder,
      syncedToFirestore: true,
    };
    persistStore();
    return res.json({ ok: true });
  });

  router.post('/admin/mirror-config', async (req, res) => {
    const admin = await requireAdmin(req, res);
    if (!admin) return;
    if (req.body?.pricing && typeof req.body.pricing === 'object') {
      store.pricing = sanitizePricingConfig({
        ...(req.body.pricing as Partial<PrintHubPricingConfig>),
        updatedBy: admin.email,
        updatedAt: new Date().toISOString(),
      });
    }
    if (req.body?.settings && typeof req.body.settings === 'object') {
      const s = req.body.settings as Partial<PrintHubShopSettings>;
      store.settings = {
        ...store.settings,
        shopNameMr:
          typeof s.shopNameMr === 'string' && s.shopNameMr.trim()
            ? s.shopNameMr.trim().slice(0, 140)
            : store.settings.shopNameMr,
        shopNameEn:
          typeof s.shopNameEn === 'string' && s.shopNameEn.trim()
            ? s.shopNameEn.trim().slice(0, 140)
            : store.settings.shopNameEn,
        upiId:
          typeof s.upiId === 'string' && s.upiId.trim()
            ? s.upiId.trim().slice(0, 100)
            : store.settings.upiId,
        upiPayeeName:
          typeof s.upiPayeeName === 'string' && s.upiPayeeName.trim()
            ? s.upiPayeeName.trim().slice(0, 100)
            : store.settings.upiPayeeName,
        contactPhone:
          typeof s.contactPhone === 'string' && s.contactPhone.trim()
            ? s.contactPhone.trim().slice(0, 20)
            : store.settings.contactPhone,
        addressMr:
          typeof s.addressMr === 'string'
            ? s.addressMr.trim().slice(0, 240)
            : store.settings.addressMr,
        addressEn:
          typeof s.addressEn === 'string'
            ? s.addressEn.trim().slice(0, 240)
            : store.settings.addressEn,
        qrTargetUrl:
          typeof s.qrTargetUrl === 'string' && s.qrTargetUrl.startsWith('https://')
            ? s.qrTargetUrl.trim().slice(0, 240)
            : store.settings.qrTargetUrl,
        acceptingOrders:
          typeof s.acceptingOrders === 'boolean' ? s.acceptingOrders : store.settings.acceptingOrders,
        maxFileSizeMb:
          typeof s.maxFileSizeMb === 'number'
            ? Math.max(1, Math.min(50, Math.round(s.maxFileSizeMb)))
            : store.settings.maxFileSizeMb,
        maxFilesPerOrder:
          typeof s.maxFilesPerOrder === 'number'
            ? Math.max(1, Math.min(20, Math.round(s.maxFilesPerOrder)))
            : store.settings.maxFilesPerOrder,
        updatedBy: admin.email,
        updatedAt: new Date().toISOString(),
      };
    }
    persistStore();
    return res.json({ pricing: store.pricing, settings: store.settings });
  });

  return router;
}
