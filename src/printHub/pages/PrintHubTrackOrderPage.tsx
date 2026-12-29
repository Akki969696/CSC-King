import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  KeyRound,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  formatDateTime,
  formatINR,
  getPaymentStatusLabel,
  getPaymentStatusStyle,
  getStatusLabel,
  getStatusStyle,
  t,
} from '../i18n';
import {
  fetchPrivateDocumentBlob,
  refreshTrackedOrder,
  requestOrderTrackingOtp,
  submitCustomerUpiReference,
  verifyOrderTrackingOtp,
} from '../service';
import type { OrderStatus, PrintHubOrder, PrintOrderFileRecord } from '../types';
import { PrintHubShell } from '../components/PrintHubShell';

interface PrintHubTrackOrderPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

const STEPS: OrderStatus[] = ['pending', 'accepted', 'printing', 'completed'];

export function PrintHubTrackOrderPage({ lang, onChangeLang }: PrintHubTrackOrderPageProps) {
  const [searchParams] = useSearchParams();
  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');

  const [step, setStep] = useState<'request' | 'verify' | 'result'>('request');
  const [maskedPhone, setMaskedPhone] = useState('');
  const [previewOtpHint, setPreviewOtpHint] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [trackToken, setTrackToken] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<PrintHubOrder | null>(null);

  const [upiRefInput, setUpiRefInput] = useState('');
  const [upiMsg, setUpiMsg] = useState('');

  const [previewModal, setPreviewModal] = useState<{
    file: PrintOrderFileRecord;
    url: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewModal?.url.startsWith('blob:')) URL.revokeObjectURL(previewModal.url);
    };
  }, [previewModal]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanOrder = orderNumber.trim().toUpperCase();
    const cleanPhone = phone.replace(/\D/g, '');
    if (!cleanOrder || cleanPhone.length !== 10) {
      setErrorMsg(
        t(
          lang,
          'कृपया अचूक ऑर्डर क्रमांक आणि १० अंकी मोबाईल नंबर लिहा.',
          'Please enter both your Order Number and 10-digit registered mobile number.'
        )
      );
      return;
    }

    setBusy(true);
    try {
      const res = await requestOrderTrackingOtp(cleanOrder, cleanPhone);
      setMaskedPhone(res.maskedPhone);
      setPreviewOtpHint(res.previewOtp);
      setStep('verify');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'OTP request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const cleanOtp = otp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setErrorMsg(t(lang, 'कृपया ६ अंकी OTP प्रविष्ट करा.', 'Please enter the 6-digit OTP.'));
      return;
    }

    setBusy(true);
    try {
      const res = await verifyOrderTrackingOtp(
        orderNumber.trim().toUpperCase(),
        phone.replace(/\D/g, ''),
        cleanOtp
      );
      setTrackedOrder(res.order);
      setTrackToken(res.trackToken);
      setUpiRefInput(res.order.upiTransactionRef || '');
      setStep('result');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Invalid OTP.');
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    if (!trackToken) return;
    setBusy(true);
    setErrorMsg('');
    try {
      const updated = await refreshTrackedOrder(trackToken);
      setTrackedOrder(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not refresh status.');
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewOwnFile = async (file: PrintOrderFileRecord) => {
    if (!trackedOrder || !trackToken) return;
    setErrorMsg('');
    try {
      const { objectUrl } = await fetchPrivateDocumentBlob(trackedOrder.id, file.fileId, {
        trackToken,
      });
      setPreviewModal({ file, url: objectUrl });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not open document preview.');
    }
  };

  const handleUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackToken || upiRefInput.trim().length < 6) return;
    setUpiMsg('');
    try {
      const updated = await submitCustomerUpiReference(trackToken, upiRefInput.trim());
      setTrackedOrder(updated);
      setUpiMsg(
        t(
          lang,
          'UPI संदर्भ नोंदवला आहे — दुकानदार पडताळणीनंतर Paid दिसेल.',
          'UPI reference submitted — awaiting manual verification by the shopkeeper.'
        )
      );
    } catch (err) {
      setUpiMsg(err instanceof Error ? err.message : 'Could not submit UPI reference.');
    }
  };

  const activeStepIndex = trackedOrder ? STEPS.indexOf(trackedOrder.status) : -1;

  return (
    <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-1 border-b border-slate-200 pb-5">
          <p className="text-xs font-semibold text-[#1D4ED8]">
            {t(lang, 'सुरक्षित OTP पडताळणीसह ऑर्डर ट्रॅकिंग', 'Secure OTP-Verified Order Tracking')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            {t(lang, 'तुमची प्रिंट ऑर्डर ट्रॅक करा', 'Track Your Print Order')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'ग्राहकांच्या गोपनीयतेसाठी ऑर्डर क्रमांक व नोंदणीकृत मोबाईल OTP पडताळल्यानंतरच तुमचा तपशील दिसतो.',
              'For customer privacy, order details are unlocked only after verifying your Order Number and mobile OTP.'
            )}
          </p>
        </div>

        {step === 'request' && (
          <form
            onSubmit={handleRequestOtp}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t(lang, 'ऑर्डर क्रमांक (Order Number)', 'Order Number')}
                </label>
                <input
                  type="text"
                  required
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                  placeholder="PH-20261213-XXXXX"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t(lang, 'नोंदणीकृत १० अंकी मोबाईल नंबर', 'Registered 10-Digit Mobile')}
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
              <span>{t(lang, 'OTP मिळवा', 'Request Verification OTP')}</span>
            </button>
          </form>
        )}

        {step === 'verify' && (
          <form
            onSubmit={handleVerifyOtp}
            className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                {t(lang, '६ अंकी OTP प्रविष्ट करा', 'Enter 6-Digit Verification OTP')}
              </h2>
              <p className="text-xs text-slate-600">
                {t(lang, `मोबाईल क्रमांक ${maskedPhone} साठी OTP तयार केला आहे (५ मिनिटांसाठी वैध).`, `Verification OTP issued for ${maskedPhone} (valid for 5 minutes).`)}
              </p>
            </div>

            {previewOtpHint && (
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-[#0B1F3A] space-y-1">
                <p className="font-bold">
                  {t(lang, 'ऑर्डर पडताळणी OTP कोड:', 'Order Verification OTP Code:')}
                </p>
                <p className="font-mono text-lg font-extrabold tracking-widest text-[#1D4ED8]">
                  {previewOtpHint}
                </p>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {t(lang, '६ अंकी OTP', '6-Digit OTP')}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full max-w-xs px-4 py-3 text-lg font-mono tracking-widest bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{t(lang, 'OTP पडताळा व स्थिती पहा', 'Verify OTP & View Order')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setOtp('');
                  setErrorMsg('');
                }}
                className="px-4 py-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {t(lang, 'मागे जा', 'Back')}
              </button>
            </div>
          </form>
        )}

        {step === 'result' && trackedOrder && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs text-slate-500 font-mono">
                  {formatDateTime(trackedOrder.createdAt, lang)}
                </p>
                <h2 className="font-display text-2xl font-extrabold font-mono text-[#0B1F3A]">
                  {trackedOrder.orderNumber}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {trackedOrder.customerName} · {trackedOrder.customerPhone}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-lg border text-xs font-bold ${getStatusStyle(trackedOrder.status)}`}
                >
                  {getStatusLabel(trackedOrder.status, lang)}
                </span>
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} />
                  <span>{t(lang, 'रिफ्रेश', 'Refresh')}</span>
                </button>
              </div>
            </div>

            {/* Progress Stepper */}
            {trackedOrder.status !== 'cancelled' ? (
              <div className="grid grid-cols-4 gap-2">
                {STEPS.map((st, idx) => {
                  const done = idx <= activeStepIndex;
                  return (
                    <div
                      key={st}
                      className={`p-3 rounded-xl border text-center ${
                        done
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-slate-50 text-slate-400 border-slate-200'
                      }`}
                    >
                      <CheckCircle2 className={`w-4 h-4 mx-auto mb-1 ${done ? 'text-[#FB923C]' : 'text-slate-300'}`} />
                      <p className="text-[11px] font-semibold leading-tight">{getStatusLabel(st, lang)}</p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm font-semibold text-red-800">
                {t(lang, 'ही ऑर्डर रद्द करण्यात आली आहे.', 'This order has been cancelled.')}
              </div>
            )}

            {/* Payment Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
              <div>
                <p className="text-slate-500">{t(lang, 'एकूण रक्कम', 'Total')}</p>
                <p className="font-mono text-base font-bold text-[#0B1F3A] tabular-nums">
                  {formatINR(trackedOrder.totalAmount)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'भरलेली रक्कम', 'Paid')}</p>
                <p className="font-mono text-base font-bold text-emerald-700 tabular-nums">
                  {formatINR(trackedOrder.amountPaid)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'बाकी रक्कम', 'Balance Due')}</p>
                <p className="font-mono text-base font-bold text-[#EA580C] tabular-nums">
                  {formatINR(trackedOrder.balanceDue)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'पेमेंट स्थिती', 'Payment')}</p>
                <span
                  className={`inline-block mt-1 px-2 py-0.5 rounded border text-[11px] font-bold ${getPaymentStatusStyle(trackedOrder.paymentStatus)}`}
                >
                  {getPaymentStatusLabel(trackedOrder.paymentStatus, lang)}
                </span>
              </div>
            </div>

            {trackedOrder.paymentStatus !== 'paid' && (
              <form onSubmit={handleUpiSubmit} className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                <input
                  type="text"
                  value={upiRefInput}
                  onChange={(e) => setUpiRefInput(e.target.value)}
                  placeholder={t(lang, 'UPI UTR / संदर्भ क्रमांक नोंदवा', 'Submit UPI UTR / Reference ID')}
                  className="flex-1 px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={upiRefInput.trim().length < 6}
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {t(lang, 'UPI संदर्भ पाठवा', 'Submit UPI Ref')}
                </button>
              </form>
            )}
            {upiMsg && <p className="text-xs font-medium text-emerald-700">{upiMsg}</p>}

            {/* Uploaded Files (Owner-Only Private Preview) */}
            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                {t(lang, 'ऑर्डरमधील कागदपत्रे', 'Documents in This Order')}
              </h3>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {trackedOrder.files.map((f) => (
                  <div key={f.fileId} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B1F3A] truncate">{f.originalName}</p>
                      <p className="font-mono text-slate-500">
                        {f.paperSize} · {f.colorMode === 'color' ? 'Color' : 'B&W'} · {f.printSide} ·{' '}
                        {f.selectedPages}p × {f.copies} · {formatINR(f.lineTotal)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handlePreviewOwnFile(f)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-[#1D4ED8] hover:bg-blue-50 font-semibold cursor-pointer shrink-0"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>{t(lang, 'पहा', 'Preview')}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStep('request');
                  setTrackedOrder(null);
                  setTrackToken('');
                  setOtp('');
                }}
                className="text-xs font-semibold text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
              >
                {t(lang, 'दुसरी ऑर्डर तपासा', 'Track Another Order')}
              </button>
            </div>
          </div>
        )}

        {previewModal && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-5 py-3 bg-[#0B1F3A] text-white flex items-center justify-between">
                <span className="text-sm font-bold truncate">{previewModal.file.originalName}</span>
                <button
                  type="button"
                  onClick={() => setPreviewModal(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4 bg-slate-100 flex-1 flex items-center justify-center min-h-[60vh]">
                {previewModal.file.mimeType === 'application/pdf' ? (
                  <iframe
                    src={previewModal.url}
                    title={previewModal.file.originalName}
                    className="w-full h-[70vh] rounded-lg bg-white"
                  />
                ) : (
                  <img
                    src={previewModal.url}
                    alt={previewModal.file.originalName}
                    className="max-w-full max-h-[70vh] object-contain rounded-lg bg-white"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </PrintHubShell>
  );
}
