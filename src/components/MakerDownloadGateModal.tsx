import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  ExternalLink,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import type { Lang } from '../data/catalog';
import {
  fetchShopUpiInfo,
  signInWithGoogleForMaker,
  signOutMakerUser,
  submitMakerPaymentRequest,
  type ShopUpiInfo,
} from '../services/makerPaymentService';
import { DEFAULT_PRINT_HUB_SETTINGS } from '../printHub/pricing';
import {
  MAKER_DOWNLOAD_PRICE_INR,
  MAKER_FORMAT_LABELS,
  MAKER_TOOL_LABELS,
  buildMakerUpiPaymentUri,
  type PaidMakerToolId,
} from '../utils/makerDownloadGate';
import type { UseMakerDownloadGateResult } from '../hooks/useMakerDownloadGate';

interface MakerDownloadGateModalProps {
  toolId: PaidMakerToolId;
  lang: Lang;
  gate: UseMakerDownloadGateResult;
}

export function MakerOwnerFreeBadge({
  isAdmin,
  lang,
}: {
  isAdmin: boolean;
  lang: Lang;
}) {
  if (!isAdmin) return null;
  const isMr = lang === 'mr';
  return (
    <div className="no-print inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold">
      <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
      <span>{isMr ? 'Owner मोफत डाउनलोड सक्रिय' : 'Owner Free Download Active'}</span>
      <Link
        to="/print-hub/admin/payments"
        className="underline decoration-emerald-600/60 hover:text-emerald-950 whitespace-nowrap"
      >
        {isMr ? '₹2 मंजुरी' : 'Approve ₹2'}
      </Link>
    </div>
  );
}

export function MakerDownloadGateModal({
  toolId,
  lang,
  gate,
}: MakerDownloadGateModalProps) {
  const isMr = lang === 'mr';
  const [shopInfo, setShopInfo] = useState<ShopUpiInfo>({
    upiId: DEFAULT_PRINT_HUB_SETTINGS.upiId,
    upiPayeeName: DEFAULT_PRINT_HUB_SETTINGS.upiPayeeName,
    shopNameMr: DEFAULT_PRINT_HUB_SETTINGS.shopNameMr,
    shopNameEn: DEFAULT_PRINT_HUB_SETTINGS.shopNameEn,
    contactPhone: DEFAULT_PRINT_HUB_SETTINGS.contactPhone,
  });
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);

  const [payerName, setPayerName] = useState('');
  const [payerPhone, setPayerPhone] = useState('');
  const [upiRef, setUpiRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (!gate.modalOpen) return;
    let active = true;
    setErrorMsg('');
    setSuccessMsg('');
    fetchShopUpiInfo().then((info) => {
      if (active) setShopInfo(info);
    });
    return () => {
      active = false;
    };
  }, [gate.modalOpen]);

  useEffect(() => {
    if (!gate.user) return;
    if (!payerName && gate.user.displayName) {
      setPayerName(gate.user.displayName);
    }
  }, [gate.user, payerName]);

  const upiUri = useMemo(() => {
    try {
      return buildMakerUpiPaymentUri({
        upiId: shopInfo.upiId,
        payeeName: shopInfo.upiPayeeName,
        toolId,
        format: gate.pendingFormat,
        amount: MAKER_DOWNLOAD_PRICE_INR,
      });
    } catch {
      return '';
    }
  }, [shopInfo.upiId, shopInfo.upiPayeeName, toolId, gate.pendingFormat]);

  useEffect(() => {
    if (!gate.modalOpen || !upiUri) {
      setQrDataUrl('');
      return;
    }
    let active = true;
    QRCode.toDataURL(upiUri, {
      width: 240,
      margin: 2,
      color: { dark: '#0A2E7A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [gate.modalOpen, upiUri]);

  if (!gate.modalOpen) return null;

  const toolLabel = isMr ? MAKER_TOOL_LABELS[toolId].mr : MAKER_TOOL_LABELS[toolId].en;
  const formatLabel = isMr
    ? MAKER_FORMAT_LABELS[gate.pendingFormat].mr
    : MAKER_FORMAT_LABELS[gate.pendingFormat].en;

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setSigningIn(true);
    try {
      await signInWithGoogleForMaker();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setErrorMsg(
          isMr
            ? 'Google लॉगिन करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.'
            : 'Google Sign-In failed. Please try again.'
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(shopInfo.upiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      await submitMakerPaymentRequest({
        toolId,
        format: gate.pendingFormat,
        payerName,
        payerPhone,
        upiTransactionRef: upiRef,
      });
      setUpiRef('');
      setSuccessMsg(
        isMr
          ? 'तुमचा ₹2 UPI व्यवहार पडताळणीसाठी पाठवला आहे! मंजूर होताच येथे डाउनलोड सुरू होईल.'
          : 'Your ₹2 UPI reference has been submitted! Download unlocks as soon as it is verified.'
      );
      await gate.refreshPayments();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isMr
          ? 'सबमिट करताना अडचण आली. पुन्हा प्रयत्न करा.'
          : 'Submission failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isMr ? '₹2 डाउनलोड पेमेंट' : '₹2 Download Payment'}
      data-testid="maker-payment-modal"
      className="no-print fixed inset-0 z-[80] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#061A40] via-[#0A3282] to-[#0E3FA3] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#F5C542]">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {isMr ? `फक्त ₹${MAKER_DOWNLOAD_PRICE_INR} डाउनलोड शुल्क` : `Only ₹${MAKER_DOWNLOAD_PRICE_INR} Download Fee`}
              </span>
            </div>
            <h2 className="font-display text-base sm:text-lg font-extrabold leading-snug">
              {toolLabel}
            </h2>
            <p className="text-xs text-blue-100/90">
              {isMr
                ? `${formatLabel} डाउनलोड करण्यासाठी ₹${MAKER_DOWNLOAD_PRICE_INR} UPI पेमेंट आवश्यक आहे.`
                : `Pay ₹${MAKER_DOWNLOAD_PRICE_INR} via UPI to unlock ${formatLabel} download.`}
            </p>
          </div>
          <button
            type="button"
            onClick={gate.closeModal}
            aria-label={isMr ? 'बंद करा' : 'Close'}
            className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[82vh] overflow-y-auto text-sm">
          {/* Case 1: Owner/Admin signed in */}
          {gate.isAdmin && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-emerald-900">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">
                    {isMr ? 'Owner खाते सत्यापित — मोफत डाउनलोड!' : 'Owner Verified — Free Download!'}
                  </p>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    {isMr
                      ? 'तुम्हाला कोणतेही शुल्क न भरता अमर्यादित डाउनलोड करता येतील.'
                      : 'You can download without paying any fee.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void gate.executeApprovedDownload()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>{isMr ? 'मोफत डाउनलोड करा' : 'Download Free'}</span>
              </button>
            </div>
          )}

          {/* Case 2: Approved unconsumed ₹2 payment exists */}
          {!gate.isAdmin && gate.approvedPayment && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-emerald-900">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold">
                    {isMr ? 'तुमचे ₹2 पेमेंट मंजूर झाले!' : 'Your ₹2 Payment is Verified!'}
                  </p>
                  <p className="text-xs text-emerald-800 mt-0.5 font-mono">
                    UTR: {gate.approvedPayment.upiTransactionRef}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={gate.checkingAccess}
                onClick={() => void gate.executeApprovedDownload()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold cursor-pointer disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{isMr ? `${formatLabel} आता डाउनलोड करा` : `Download ${formatLabel} Now`}</span>
              </button>
            </div>
          )}

          {/* Case 3: Not signed in yet */}
          {!gate.user && !gate.isAdmin && (
            <div className="space-y-4">
              {/* Show QR upfront so customer knows exact fee */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex flex-col sm:flex-row items-center gap-4">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="₹2 UPI QR Code"
                    className="w-32 h-32 rounded-xl bg-white border border-slate-200 p-1 shrink-0"
                  />
                ) : (
                  <div className="w-32 h-32 rounded-xl bg-slate-200 animate-pulse shrink-0" />
                )}
                <div className="space-y-2 text-center sm:text-left min-w-0">
                  <p className="font-display text-xl font-extrabold text-[#0A3282]">
                    ₹{MAKER_DOWNLOAD_PRICE_INR} <span className="text-xs font-semibold text-slate-600">/ {isMr ? 'डाउनलोड' : 'Download'}</span>
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {isMr
                      ? 'प्रथम Google खात्याने लॉगिन करा, नंतर PhonePe / GPay / Paytm ने ₹2 भरून UTR क्रमांक सबमिट करा.'
                      : 'Sign in with Google first, then pay ₹2 via any UPI app and submit your UTR number.'}
                  </p>
                  <p className="font-mono text-[11px] font-bold text-slate-700 truncate">
                    UPI: {shopInfo.upiId}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleGoogleLogin()}
                data-testid="maker-google-signin-btn"
                className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#0A3282] hover:bg-[#082665] text-white font-bold shadow-sm cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4 text-[#F5C542]" />
                <span>
                  {signingIn
                    ? isMr
                      ? 'लॉगिन होत आहे...'
                      : 'Signing in...'
                    : isMr
                    ? 'Google ने लॉगिन करा (पुढे जा)'
                    : 'Continue with Google Sign-In'}
                </span>
              </button>

              <p className="text-center text-xs text-slate-600 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                {isMr
                  ? 'मालक / Admin असल्यास आपल्या Google खात्याने लॉगिन करा — तुम्हाला सर्व डाउनलोड्स मोफत मिळतील.'
                  : 'Owner / Admin? Sign in with your authorized Google account for free downloads.'}
              </p>
            </div>
          )}

          {/* Case 4: Customer signed in — Pending UTR Verification */}
          {gate.user && !gate.isAdmin && !gate.approvedPayment && gate.pendingPayment && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-amber-950">
                <Clock3 className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="font-extrabold">
                    {isMr ? 'पडताळणी सुरू आहे (Pending Verification)' : 'Verification in Progress'}
                  </p>
                  <p className="text-xs text-amber-900">
                    {isMr
                      ? 'तुमचे ₹2 UPI पेमेंट तपासले जात आहे. Admin ने मंजूर करताच येथे थेट डाउनलोड बटण येईल.'
                      : 'Your ₹2 UPI payment is awaiting admin verification. Once approved, the download button will appear automatically.'}
                  </p>
                  <p className="font-mono text-xs font-bold text-amber-950">
                    UTR: {gate.pendingPayment.upiTransactionRef} · {gate.pendingPayment.payerPhone}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={gate.checkingAccess}
                onClick={() => void gate.refreshPayments()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${gate.checkingAccess ? 'animate-spin' : ''}`} />
                <span>{isMr ? 'मंजुरी स्थिती तपासा' : 'Check Approval Status'}</span>
              </button>
            </div>
          )}

          {/* Case 5: Customer signed in — Ready to pay ₹2 & submit UTR */}
          {gate.user && !gate.isAdmin && !gate.approvedPayment && !gate.pendingPayment && (
            <div className="space-y-4">
              {gate.rejectedPayment && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-900">
                  <XCircle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  <span>
                    {isMr
                      ? `मागील UTR (${gate.rejectedPayment.upiTransactionRef}) नाकारला गेला. कृपया अचूक पेमेंट तपशील पुन्हा टाका.`
                      : `Previous UTR (${gate.rejectedPayment.upiTransactionRef}) was rejected. Please submit a valid payment reference.`}
                  </span>
                </div>
              )}

              {/* Signed-in account bar */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                <span className="truncate font-semibold text-slate-700">
                  {gate.user.displayName || gate.user.email}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutMakerUser()}
                  className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-semibold shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{isMr ? 'बदल' : 'Switch'}</span>
                </button>
              </div>

              {/* UPI QR + Copy + Mobile Intent */}
              <div className="rounded-xl bg-blue-50/60 border border-blue-200 p-4 flex flex-col sm:flex-row items-center gap-4">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="₹2 UPI QR"
                    className="w-36 h-36 rounded-xl bg-white border border-blue-200 p-1.5 shrink-0"
                  />
                ) : (
                  <div className="w-36 h-36 rounded-xl bg-blue-100 animate-pulse shrink-0" />
                )}
                <div className="space-y-2.5 text-center sm:text-left min-w-0 flex-1">
                  <div>
                    <p className="text-xs font-bold text-[#0A3282]">
                      {isMr ? '१. खालील QR स्कॅन करून ₹2 भरा' : '1. Scan QR & Pay ₹2'}
                    </p>
                    <p className="text-[11px] text-slate-600">{shopInfo.upiPayeeName}</p>
                  </div>

                  <div className="flex items-center justify-center sm:justify-start gap-1.5">
                    <span className="font-mono text-xs font-bold text-slate-900 bg-white border border-slate-200 px-2.5 py-1 rounded-lg truncate">
                      {shopInfo.upiId}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyUpi()}
                      className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-[#0A3282] cursor-pointer shrink-0"
                      title={isMr ? 'UPI ID कॉपी करा' : 'Copy UPI ID'}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {copiedUpi && (
                    <p className="text-[11px] font-bold text-emerald-700">
                      {isMr ? 'UPI ID कॉपी झाला!' : 'UPI ID copied!'}
                    </p>
                  )}

                  {upiUri && (
                    <a
                      href={upiUri}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0A3282] hover:bg-[#082665] text-white text-xs font-bold"
                    >
                      <Smartphone className="w-3.5 h-3.5 text-[#F5C542]" />
                      <span>{isMr ? 'UPI अ‍ॅपने ₹2 भरा' : 'Pay ₹2 via UPI App'}</span>
                      <ExternalLink className="w-3 h-3 opacity-80" />
                    </a>
                  )}
                </div>
              </div>

              {/* UTR Submission Form */}
              <form onSubmit={handleSubmitUtr} className="space-y-3">
                <p className="text-xs font-bold text-slate-800">
                  {isMr
                    ? '२. पेमेंट झाल्यावर खालील तपशील भरा (UTR / Reference):'
                    : '2. After paying ₹2, enter your UTR / Transaction Reference:'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isMr ? 'तुमचे नाव *' : 'Full Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={payerName}
                      onChange={(e) => setPayerName(e.target.value)}
                      placeholder={isMr ? 'उदा. राहुल पाटील' : 'e.g. Rahul Patil'}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isMr ? 'मोबाईल क्रमांक (१० अंकी) *' : '10-Digit Mobile *'}
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={14}
                      value={payerPhone}
                      onChange={(e) => setPayerPhone(e.target.value)}
                      placeholder="98XXXXXXXX"
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    {isMr ? 'UPI Transaction ID / UTR क्रमांक *' : 'UPI Transaction ID / UTR Reference *'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    maxLength={80}
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder={isMr ? 'उदा. 434512345678' : 'e.g. 434512345678'}
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {submitting
                      ? isMr
                        ? 'सबमिट होत आहे...'
                        : 'Submitting...'
                      : isMr
                      ? '₹2 पेमेंट पडताळणीसाठी पाठवा'
                      : 'Submit ₹2 Payment for Verification'}
                  </span>
                </button>
              </form>
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
              {successMsg}
            </p>
          )}

          <p className="text-[11px] text-slate-500 text-center leading-relaxed pt-1 border-t border-slate-100">
            {isMr
              ? `काही अडचण आल्यास संपर्क: +91 ${shopInfo.contactPhone} · एकदा पेमेंट मंजूर झाल्यावर १ HD डाउनलोड लगेच सुरू होईल.`
              : `Need help? Call +91 ${shopInfo.contactPhone} · Once verified, your HD download unlocks immediately.`}
          </p>
        </div>
      </div>
    </div>
  );
}
