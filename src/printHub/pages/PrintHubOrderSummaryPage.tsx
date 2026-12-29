import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  Banknote,
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { formatINR, t } from '../i18n';
import { buildUpiPaymentUri, calculateOrderPrice } from '../pricing';
import { createPrintHubOrder } from '../service';
import { usePrintHub } from '../PrintHubContext';
import { PrintHubShell } from '../components/PrintHubShell';

interface PrintHubOrderSummaryPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubOrderSummaryPage({ lang, onChangeLang }: PrintHubOrderSummaryPageProps) {
  const navigate = useNavigate();
  const {
    pricing,
    settings,
    draft,
    updateDraftMeta,
    resetDraft,
    setLastCreatedOrder,
  } = usePrintHub();

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [upiQrUrl, setUpiQrUrl] = useState('');

  const summary = useMemo(() => {
    if (draft.files.length === 0) return null;
    return calculateOrderPrice(
      draft.files.map((f) => ({
        totalPages: f.totalPages,
        paperSize: f.settings.paperSize,
        colorMode: f.settings.colorMode,
        printSide: f.settings.printSide,
        copies: f.settings.copies,
        pageSelection: f.settings.pageSelection,
        customPageRange: f.settings.customPageRange,
      })),
      pricing
    );
  }, [draft.files, pricing]);

  useEffect(() => {
    if (draft.preferredPaymentMethod !== 'upi' || !summary?.totalAmount) {
      setUpiQrUrl('');
      return;
    }
    const uri = buildUpiPaymentUri({
      upiId: settings.upiId,
      payeeName: settings.upiPayeeName,
      amount: summary.totalAmount,
      orderNumber: draft.draftOrderId.slice(-6).toUpperCase(),
    });
    QRCode.toDataURL(uri, { width: 280, margin: 1, color: { dark: '#0B1F3A', light: '#FFFFFF' } })
      .then(setUpiQrUrl)
      .catch(() => setUpiQrUrl(''));
  }, [draft.preferredPaymentMethod, draft.draftOrderId, settings.upiId, settings.upiPayeeName, summary?.totalAmount]);

  if (draft.files.length === 0) {
    return (
      <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
            {t(lang, 'कोणतीही फाईल निवडलेली नाही', 'No Documents in Your Order')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'कृपया आधी PDF किंवा फोटो अपलोड करून प्रिंट सेटिंग्ज निवडा.',
              'Please upload your PDF or image files first to calculate your order.'
            )}
          </p>
          <Link
            to="/print-hub/upload"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#EA580C] text-white text-sm font-bold"
          >
            {t(lang, 'फाईल अपलोड पेजवर जा', 'Go to Upload Page')}
          </Link>
        </div>
      </PrintHubShell>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = draft.customerName.trim();
    const cleanPhone = draft.customerPhone.replace(/\D/g, '');

    if (cleanName.length < 2) {
      setErrorMsg(t(lang, 'कृपया तुमचे पूर्ण नाव लिहा.', 'Please enter your full name.'));
      return;
    }
    if (cleanPhone.length !== 10) {
      setErrorMsg(
        t(lang, 'कृपया अचूक १० अंकी मोबाईल नंबर लिहा.', 'Please enter a valid 10-digit mobile number.')
      );
      return;
    }

    if (draft.files.some((f) => !f.uploadedFileId)) {
      setErrorMsg(
        t(
          lang,
          'कृपया सर्व फाईल्स अपलोड होईपर्यंत थांबा किंवा परत जाऊन तपासा.',
          'Some files have not finished uploading. Please return to the upload step.'
        )
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await createPrintHubOrder({
        draftOrderId: draft.draftOrderId,
        customerName: cleanName,
        customerPhone: cleanPhone,
        notes: draft.notes.trim(),
        paymentMethod: draft.preferredPaymentMethod,
        upiTransactionRef:
          draft.preferredPaymentMethod === 'upi' ? draft.upiTransactionRef.trim() : '',
        files: draft.files.map((f) => ({
          fileId: f.uploadedFileId!,
          colorMode: f.settings.colorMode,
          paperSize: f.settings.paperSize,
          printSide: f.settings.printSide,
          copies: f.settings.copies,
          pageSelection: f.settings.pageSelection,
          customPageRange: f.settings.customPageRange,
        })),
      });

      setLastCreatedOrder(result);
      resetDraft();
      navigate('/print-hub/order-success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Order submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {t(lang, 'टप्पा २ / २ · ग्राहक माहिती व ऑर्डर पुष्टी', 'Step 2 of 2 · Customer Details & Confirm')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              {t(lang, 'ऑर्डर सारांश (Order Summary)', 'Order Summary & Checkout')}
            </h1>
          </div>

          <Link
            to="/print-hub/upload"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:text-[#0B1F3A]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(lang, 'फाईल बदला', 'Edit Files')}</span>
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Customer Info + Payment Choice */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                {t(lang, 'ग्राहक माहिती', 'Customer Information')}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t(lang, 'पूर्ण नाव *', 'Full Name *')}
                  </label>
                  <input
                    type="text"
                    required
                    value={draft.customerName}
                    onChange={(e) => updateDraftMeta({ customerName: e.target.value })}
                    placeholder={t(lang, 'उदा. अमोल देशमुख', 'e.g. Amol Deshmukh')}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    {t(lang, 'मोबाईल नंबर (१० अंकी) *', '10-Digit Mobile Number *')}
                  </label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={draft.customerPhone}
                    onChange={(e) =>
                      updateDraftMeta({ customerPhone: e.target.value.replace(/\D/g, '').slice(0, 10) })
                    }
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {t(lang, 'विशेष सूचना (ऐच्छिक)', 'Optional Printing Notes')}
                </label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={draft.notes}
                  onChange={(e) => updateDraftMeta({ notes: e.target.value })}
                  placeholder={t(
                    lang,
                    'उदा. स्टॅपल करा, स्पायरल बाइंडिंग हवे, तातडीने प्रिंट हवी...',
                    'e.g. Staple sets separately, thick cover page, urgent pickup...'
                  )}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30 focus:border-[#1D4ED8]"
                />
              </div>
            </section>

            {/* Payment Preference (Cash or UPI — never auto-marked Paid) */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {t(lang, 'पेमेंट पद्धत निवडा (Cash / UPI)', 'Payment Method (Cash or UPI)')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    lang,
                    'पेमेंटची पडताळणी दुकानदाराने स्वतः तपासल्यानंतरच पावतीवर Paid नोंदवले जाते.',
                    'Payments are marked Paid only after manual verification by the shopkeeper.'
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => updateDraftMeta({ preferredPaymentMethod: 'cash' })}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    draft.preferredPaymentMethod === 'cash'
                      ? 'border-[#0B1F3A] bg-[#0B1F3A]/5 ring-1 ring-[#0B1F3A]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1F3A]">
                    <Banknote className="w-4 h-4 text-[#EA580C]" />
                    <span>{t(lang, 'काउंटरवर रोख (Cash)', 'Pay Cash at Counter')}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {t(lang, 'प्रिंट घेताना केंद्रावर रोख रक्कम भरा.', 'Pay in cash when collecting your prints.')}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => updateDraftMeta({ preferredPaymentMethod: 'upi' })}
                  className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                    draft.preferredPaymentMethod === 'upi'
                      ? 'border-[#1D4ED8] bg-blue-50/60 ring-1 ring-[#1D4ED8]'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1F3A]">
                    <QrCode className="w-4 h-4 text-[#1D4ED8]" />
                    <span>{t(lang, 'UPI पेमेंट (QR कोड)', 'Pay via UPI QR')}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {t(lang, 'PhonePe, GPay, Paytm द्वारे स्कॅन करून भरा.', 'Scan shop UPI QR and share UTR reference.')}
                  </p>
                </button>
              </div>

              {draft.preferredPaymentMethod === 'upi' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    {upiQrUrl && (
                      <img
                        src={upiQrUrl}
                        alt="Shop UPI Payment QR"
                        className="w-36 h-36 rounded-lg border border-slate-200 bg-white p-1.5 shrink-0"
                      />
                    )}
                    <div className="space-y-1.5 text-xs text-slate-700">
                      <p className="font-bold text-[#0B1F3A] text-sm">
                        {t(lang, 'दुकान UPI तपशील', 'Shop UPI Details')}
                      </p>
                      <p>
                        UPI ID: <span className="font-mono font-bold text-[#1D4ED8]">{settings.upiId}</span>
                      </p>
                      <p>
                        {t(lang, 'नाव', 'Payee')}: <span className="font-semibold">{settings.upiPayeeName}</span>
                      </p>
                      <p>
                        {t(lang, 'रक्कम', 'Amount')}:{' '}
                        <span className="font-mono font-bold text-[#EA580C]">
                          {formatINR(summary?.totalAmount || 0)}
                        </span>
                      </p>
                      <p className="text-slate-500">
                        {t(
                          lang,
                          'UPI पेमेंट केल्यानंतर १२ अंकी UTR / Transaction ID खाली नोंदवा (किंवा ऑर्डर दिल्यानंतरही देऊ शकता).',
                          'After paying via UPI, enter the 12-digit UTR / Transaction ID below (or submit later from Order Success / Track Order).'
                        )}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {t(lang, 'UPI Transaction / UTR Reference (ऐच्छिक)', 'UPI Transaction / UTR Reference (Optional)')}
                    </label>
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.upiTransactionRef}
                      onChange={(e) => updateDraftMeta({ upiTransactionRef: e.target.value })}
                      placeholder={t(lang, 'उदा. 434512345678', 'e.g. 434512345678')}
                      className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                    />
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Itemized Price Breakdown & Submit */}
          <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
              {t(lang, 'फाईल व दर तपशील', 'Order Breakdown')}
            </h2>

            <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
              {draft.files.map((item, idx) => {
                const br = summary?.fileBreakdowns[idx];
                return (
                  <div key={item.localId} className="py-3 flex items-start justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B1F3A] truncate">{item.file.name}</p>
                      <p className="text-slate-500 font-mono mt-0.5">
                        {item.settings.paperSize} · {item.settings.colorMode === 'color' ? 'Color' : 'B&W'} ·{' '}
                        {item.settings.printSide === 'double' ? 'Double' : 'Single'} ·{' '}
                        {br?.selectedPages || item.totalPages}p × {item.settings.copies}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#0B1F3A] shrink-0 tabular-nums">
                      {formatINR(br?.lineTotal || 0)}
                    </span>
                  </div>
                );
              })}
            </div>

            {summary && (
              <div className="border-t border-slate-200 pt-4 space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{t(lang, 'एकूण प्रिंट पाने', 'Total Impressions')}</span>
                  <span className="font-mono font-semibold tabular-nums">{summary.totalPrintablePages}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t(lang, 'उप-एकूण', 'Subtotal')}</span>
                  <span className="font-mono font-semibold tabular-nums">{formatINR(summary.subtotal)}</span>
                </div>
                {summary.minimumChargeApplied && (
                  <div className="flex justify-between text-xs text-amber-800">
                    <span>{t(lang, 'किमान ऑर्डर शुल्क', 'Minimum Order Charge')}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatINR(pricing.minimumOrderCharge)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                  <span className="font-display font-bold text-[#0B1F3A]">
                    {t(lang, 'एकूण देय रक्कम', 'Total Payable')}
                  </span>
                  <span className="font-mono text-2xl font-extrabold text-[#EA580C] tabular-nums">
                    {formatINR(summary.totalAmount)}
                  </span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t(lang, 'ऑर्डर तयार होत आहे...', 'Validating & Placing Order...')}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{t(lang, 'प्रिंट ऑर्डर कन्फर्म करा', 'Confirm & Submit Print Order')}</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
              <span>
                {t(
                  lang,
                  'सर्व्हर-सत्यापित किंमत व सुरक्षित खाजगी फाईल स्टोरेज.',
                  'Server-verified pricing and private encrypted document storage.'
                )}
              </span>
            </p>
          </aside>
        </form>
      </div>
    </PrintHubShell>
  );
}
