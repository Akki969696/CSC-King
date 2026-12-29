import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  CheckCircle2,
  Copy,
  Printer,
  Search,
  Upload,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  formatDateTime,
  formatINR,
  getPaymentStatusLabel,
  getStatusLabel,
  t,
} from '../i18n';
import { buildUpiPaymentUri } from '../pricing';
import { submitCustomerUpiReference } from '../service';
import { usePrintHub } from '../PrintHubContext';
import { PrintHubShell } from '../components/PrintHubShell';

interface PrintHubOrderSuccessPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubOrderSuccessPage({ lang, onChangeLang }: PrintHubOrderSuccessPageProps) {
  const { lastCreatedOrder, setLastCreatedOrder, settings } = usePrintHub();
  const [copied, setCopied] = useState(false);
  const [upiQr, setUpiQr] = useState('');
  const [upiRefInput, setUpiRefInput] = useState(lastCreatedOrder?.order.upiTransactionRef || '');
  const [upiSubmitting, setUpiSubmitting] = useState(false);
  const [upiMessage, setUpiMessage] = useState('');

  const order = lastCreatedOrder?.order;
  const trackToken = lastCreatedOrder?.trackToken;

  useEffect(() => {
    if (!order) return;
    const uri = buildUpiPaymentUri({
      upiId: settings.upiId,
      payeeName: settings.upiPayeeName,
      amount: order.balanceDue > 0 ? order.balanceDue : order.totalAmount,
      orderNumber: order.orderNumber,
    });
    QRCode.toDataURL(uri, { width: 260, margin: 1, color: { dark: '#0B1F3A', light: '#FFFFFF' } })
      .then(setUpiQr)
      .catch(() => setUpiQr(''));
  }, [order, settings.upiId, settings.upiPayeeName]);

  if (!order) {
    return (
      <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
        <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#0B1F3A]">
            {t(lang, 'नुकतीच दिलेली ऑर्डर उपलब्ध नाही', 'No Recent Order Found')}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              lang,
              'तुमच्या आधीच्या ऑर्डरची स्थिती पाहण्यासाठी ट्रॅक ऑर्डर पेज वापरा किंवा नवीन ऑर्डर द्या.',
              'Track an existing order using your order number and mobile OTP, or upload a new print job.'
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/print-hub/track-order"
              className="px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold"
            >
              {t(lang, 'ऑर्डर ट्रॅक करा', 'Track Order')}
            </Link>
            <Link
              to="/print-hub/upload"
              className="px-5 py-2.5 rounded-xl bg-[#EA580C] text-white text-sm font-semibold"
            >
              {t(lang, 'नवीन प्रिंट ऑर्डर', 'New Print Order')}
            </Link>
          </div>
        </div>
      </PrintHubShell>
    );
  }

  const handleCopyOrderNo = () => {
    navigator.clipboard?.writeText(order.orderNumber).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmitUpiRef = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackToken || upiRefInput.trim().length < 6) return;
    setUpiSubmitting(true);
    setUpiMessage('');
    try {
      const updated = await submitCustomerUpiReference(trackToken, upiRefInput.trim());
      setLastCreatedOrder({ order: updated, trackToken });
      setUpiMessage(
        t(
          lang,
          'UPI संदर्भ क्रमांक नोंदवला गेला आहे. दुकानदार पडताळणी केल्यानंतर पेमेंट Paid होईल.',
          'UPI reference submitted. The shopkeeper will manually verify and mark your payment as Paid.'
        )
      );
    } catch (err) {
      setUpiMessage(err instanceof Error ? err.message : 'Failed to save UPI reference.');
    } finally {
      setUpiSubmitting(false);
    }
  };

  return (
    <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        {/* Confirmation Card */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="bg-[#0B1F3A] text-white px-6 py-6 flex flex-wrap items-center justify-between gap-4 border-b-4 border-[#EA580C]">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-blue-200 font-medium">
                  {t(lang, 'ऑर्डर यशस्वीरित्या प्राप्त झाली', 'Print Order Received Successfully')}
                </p>
                <h1 className="font-display text-2xl font-extrabold font-mono tracking-tight">
                  {order.orderNumber}
                </h1>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyOrderNo}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white cursor-pointer no-print"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{copied ? t(lang, 'कॉपी झाले!', 'Copied!') : t(lang, 'ऑर्डर नं. कॉपी करा', 'Copy Number')}</span>
            </button>
          </div>

          <div className="p-6 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-slate-200 pb-5">
              <div>
                <p className="text-slate-500">{t(lang, 'ग्राहक', 'Customer')}</p>
                <p className="font-bold text-[#0B1F3A] mt-0.5">{order.customerName}</p>
                <p className="font-mono text-slate-600">{order.customerPhone}</p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'स्थिती', 'Order Status')}</p>
                <p className="font-bold text-[#1D4ED8] mt-0.5">{getStatusLabel(order.status, lang)}</p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'पेमेंट स्थिती', 'Payment Status')}</p>
                <p className="font-bold text-[#0B1F3A] mt-0.5">
                  {getPaymentStatusLabel(order.paymentStatus, lang)}
                </p>
              </div>
              <div>
                <p className="text-slate-500">{t(lang, 'एकूण रक्कम', 'Verified Total')}</p>
                <p className="font-mono text-lg font-extrabold text-[#EA580C] tabular-nums">
                  {formatINR(order.totalAmount)}
                </p>
              </div>
            </div>

            {/* Files list */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-700">
                {t(lang, 'अपलोड केलेल्या फाईल्स', 'Ordered Documents')} ({order.files.length}) ·{' '}
                <span className="font-mono">{formatDateTime(order.createdAt, lang)}</span>
              </p>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                {order.files.map((f) => (
                  <div key={f.fileId} className="px-4 py-3 flex items-center justify-between gap-3 text-xs bg-slate-50/60">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B1F3A] truncate">{f.originalName}</p>
                      <p className="font-mono text-slate-500">
                        {f.paperSize} · {f.colorMode === 'color' ? 'Color' : 'B&W'} ·{' '}
                        {f.printSide === 'double' ? 'Double' : 'Single'} · {f.selectedPages}p × {f.copies}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-[#0B1F3A] shrink-0 tabular-nums">
                      {formatINR(f.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* UPI Payment QR & Manual Verification Reference Box */}
            {order.paymentStatus !== 'paid' && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-5 no-print">
                {upiQr && (
                  <img
                    src={upiQr}
                    alt="UPI Payment QR"
                    className="w-36 h-36 rounded-xl border border-slate-200 bg-white p-1.5 shrink-0"
                  />
                )}
                <div className="space-y-3 flex-1 w-full">
                  <div className="space-y-1">
                    <p className="font-display text-sm font-bold text-[#0B1F3A]">
                      {t(lang, 'UPI ने पैसे भरायचे असल्यास (ऐच्छिक)', 'Pay Now via UPI (Optional) or Cash at Counter')}
                    </p>
                    <p className="text-xs text-slate-600">
                      UPI ID: <span className="font-mono font-bold text-[#1D4ED8]">{settings.upiId}</span> ·{' '}
                      {t(lang, 'रक्कम', 'Amount')}:{' '}
                      <span className="font-mono font-bold">{formatINR(order.totalAmount)}</span>
                    </p>
                  </div>

                  <form onSubmit={handleSubmitUpiRef} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={upiRefInput}
                      onChange={(e) => setUpiRefInput(e.target.value)}
                      placeholder={t(lang, 'UPI UTR / Transaction ID टाका', 'Enter UPI UTR / Transaction Ref')}
                      className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                    />
                    <button
                      type="submit"
                      disabled={upiSubmitting || upiRefInput.trim().length < 6}
                      className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      {upiSubmitting
                        ? t(lang, 'नोंदवत आहे...', 'Saving...')
                        : t(lang, 'UTR संदर्भ पाठवा', 'Submit UPI Ref')}
                    </button>
                  </form>
                  {upiMessage && <p className="text-xs font-medium text-emerald-700">{upiMessage}</p>}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 no-print">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{t(lang, 'पावती प्रिंट करा', 'Print Receipt')}</span>
                </button>
                <Link
                  to={`/print-hub/track-order?order=${encodeURIComponent(order.orderNumber)}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-semibold"
                >
                  <Search className="w-4 h-4" />
                  <span>{t(lang, 'ऑर्डर ट्रॅक करा', 'Track This Order')}</span>
                </Link>
              </div>

              <Link
                to="/print-hub/upload"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold"
              >
                <Upload className="w-4 h-4" />
                <span>{t(lang, 'आणखी डॉक्युमेंट अपलोड करा', 'Place Another Order')}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </PrintHubShell>
  );
}
