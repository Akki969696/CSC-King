import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Banknote,
  CheckCircle2,
  Printer,
  QrCode,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  formatDateTime,
  formatINR,
  getPaymentStatusLabel,
  getPaymentStatusStyle,
  t,
} from '../i18n';
import { buildUpiPaymentUri } from '../pricing';
import { adminRecordPayment, adminVerifyExistingPayment } from '../service';
import { usePrintHub } from '../PrintHubContext';
import type { PrintHubOrder, PrintHubPayment } from '../types';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';
import { usePrintHubAdminData } from './usePrintHubAdminData';
import {
  adminFetchMakerDownloadPayments,
  adminUpdateMakerPaymentStatus,
  type MakerDownloadPaymentRecord,
} from '../../services/makerPaymentService';
import { MAKER_TOOL_LABELS } from '../../utils/makerDownloadGate';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminPaymentsPage({ lang, onChangeLang }: Props) {
  const { settings } = usePrintHub();
  const { orders, payments, metrics, syncing, runSync } = usePrintHubAdminData();

  const [methodFilter, setMethodFilter] = useState<'all' | 'cash' | 'upi'>('all');
  const [activeOrder, setActiveOrder] = useState<PrintHubOrder | null>(null);
  const [payMethod, setPayMethod] = useState<'cash' | 'upi'>('cash');
  const [payAmount, setPayAmount] = useState('');
  const [upiRef, setUpiRef] = useState('');
  const [payNote, setPayNote] = useState('');
  const [upiQr, setUpiQr] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [receiptOrder, setReceiptOrder] = useState<PrintHubOrder | null>(null);
  const [makerPayments, setMakerPayments] = useState<MakerDownloadPaymentRecord[]>([]);
  const [makerLoading, setMakerLoading] = useState(false);

  const loadMakerPayments = async () => {
    setMakerLoading(true);
    try {
      const list = await adminFetchMakerDownloadPayments(60);
      setMakerPayments(list);
    } catch {
      // Leave current list unchanged on transient error
    } finally {
      setMakerLoading(false);
    }
  };

  useEffect(() => {
    void loadMakerPayments();
  }, []);

  const handleMakerPaymentDecision = async (
    payment: MakerDownloadPaymentRecord,
    status: 'paid' | 'rejected'
  ) => {
    setBusy(true);
    try {
      await adminUpdateMakerPaymentStatus({ payment, status });
      setMakerPayments((prev) =>
        prev.map((item) =>
          item.id === payment.id
            ? { ...item, status, verifiedAt: status === 'paid' ? new Date().toISOString() : null }
            : item
        )
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update payment status.');
    } finally {
      setBusy(false);
    }
  };

  const pendingMakerPayments = useMemo(
    () => makerPayments.filter((p) => p.status === 'pending_verification'),
    [makerPayments]
  );

  const unpaidOrders = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled' && o.balanceDue > 0.01),
    [orders]
  );

  const pendingUpiPayments = useMemo(
    () => payments.filter((p) => p.method === 'upi' && p.status === 'pending_verification'),
    [payments]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => methodFilter === 'all' || p.method === methodFilter),
    [payments, methodFilter]
  );

  useEffect(() => {
    if (!activeOrder || payMethod !== 'upi') {
      setUpiQr('');
      return;
    }
    const amt = Math.max(1, Number(payAmount) || activeOrder.balanceDue);
    const uri = buildUpiPaymentUri({
      upiId: settings.upiId,
      payeeName: settings.upiPayeeName,
      amount: amt,
      orderNumber: activeOrder.orderNumber,
    });
    QRCode.toDataURL(uri, { width: 220, margin: 1, color: { dark: '#0B1F3A', light: '#FFFFFF' } })
      .then(setUpiQr)
      .catch(() => setUpiQr(''));
  }, [activeOrder, payMethod, payAmount, settings.upiId, settings.upiPayeeName]);

  const openPaymentModal = (order: PrintHubOrder, defaultMethod: 'cash' | 'upi') => {
    setActiveOrder(order);
    setPayMethod(defaultMethod);
    setPayAmount(String(order.balanceDue));
    setUpiRef(order.upiTransactionRef || '');
    setPayNote('');
    setErrorMsg('');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;
    setErrorMsg('');
    const amt = Number(payAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setErrorMsg(t(lang, 'कृपया योग्य रक्कम टाका.', 'Please enter a valid positive amount.'));
      return;
    }
    if (payMethod === 'upi' && upiRef.trim().length < 6) {
      setErrorMsg(
        t(
          lang,
          'UPI पेमेंट सत्यापित करण्यासाठी UTR / संदर्भ क्रमांक आवश्यक आहे.',
          'Please enter the verified UPI Transaction / UTR Reference before marking UPI as Paid.'
        )
      );
      return;
    }

    setBusy(true);
    try {
      const updated = await adminRecordPayment(activeOrder, {
        method: payMethod,
        amount: amt,
        upiTransactionRef: payMethod === 'upi' ? upiRef.trim() : undefined,
        note: payNote.trim(),
        markVerified: true,
      });
      setActiveOrder(null);
      setReceiptOrder(updated);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyPendingUpi = async (payment: PrintHubPayment) => {
    const order = orders.find((o) => o.id === payment.orderId);
    if (!order) return;
    setBusy(true);
    try {
      await adminVerifyExistingPayment(payment, order);
    } finally {
      setBusy(false);
    }
  };

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="पेमेंट व्यवस्थापन (Cash & UPI)"
      titleEn="Cash & UPI Payments"
      onSync={() => void runSync()}
      syncing={syncing}
    >
      <div className="space-y-6">
        {/* Collection Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'एकूण रोख संकलन (Cash)', 'Cash Collected')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums">
              {formatINR(metrics.cashCollected)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'एकूण UPI संकलन (Verified)', 'Verified UPI Collected')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#1D4ED8] mt-1 tabular-nums">
              {formatINR(metrics.upiCollected)}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-500">{t(lang, 'बाकी येणे (Pending Balance)', 'Pending Dues')}</p>
            <p className="font-mono text-2xl font-extrabold text-[#EA580C] mt-1 tabular-nums">
              {formatINR(metrics.pendingPaymentAmount)}
            </p>
          </div>
        </section>

        {/* ₹2 Maker Tools Download Payment Approvals */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0A3282]" />
                <span>
                  {t(
                    lang,
                    `₹2 मेकर डाउनलोड पेमेंट्स (मंजुरी प्रलंबित: ${pendingMakerPayments.length})`,
                    `₹2 Maker Download Payments (Pending: ${pendingMakerPayments.length})`
                  )}
                </span>
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {t(
                  lang,
                  'बायोडेटा, लग्नपत्रिका, रेझ्युमे आणि व्हिजिटिंग कार्ड डाउनलोडसाठी आलेले ₹2 UPI UTR विनंत्या येथे तपासून मंजूर करा.',
                  'Verify incoming ₹2 UPI UTR requests for Biodata, Wedding Card, Resume CV, and Visiting Card downloads.'
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={makerLoading}
              onClick={() => void loadMakerPayments()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${makerLoading ? 'animate-spin' : ''}`} />
              <span>{t(lang, 'रिफ्रेश', 'Refresh')}</span>
            </button>
          </div>

          {makerPayments.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              {t(
                lang,
                'अद्याप कोणतीही ₹2 डाउनलोड पेमेंट विनंती आलेली नाही.',
                'No ₹2 download payment requests submitted yet.'
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">{t(lang, 'दिनांक', 'Date')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'टूल व फॉरमॅट', 'Tool & Format')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'ग्राहक', 'Customer')}</th>
                    <th className="py-2.5 px-3 font-semibold">UTR / Ref</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'स्थिती', 'Status')}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t(lang, 'कृती', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {makerPayments.map((mp) => (
                    <tr key={mp.id} className={mp.status === 'pending_verification' ? 'bg-amber-50/50' : ''}>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {formatDateTime(mp.createdAt, lang)}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-bold text-[#0B1F3A]">
                          {lang === 'mr'
                            ? MAKER_TOOL_LABELS[mp.toolId].shortMr
                            : MAKER_TOOL_LABELS[mp.toolId].shortEn}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-slate-500">
                          {mp.format} · ₹{mp.amount}
                        </p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-800">{mp.payerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{mp.payerPhone}</p>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-[#0A3282]">
                        {mp.upiTransactionRef}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            mp.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : mp.status === 'rejected'
                              ? 'bg-rose-50 text-rose-800 border-rose-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {mp.status === 'paid'
                            ? mp.consumed
                              ? t(lang, 'मंजूर (वापरले)', 'Paid (Used)')
                              : t(lang, 'मंजूर (डाउनलोड बाकी)', 'Paid (Ready)')
                            : mp.status === 'rejected'
                            ? t(lang, 'नाकारले', 'Rejected')
                            : t(lang, 'तपासणी बाकी', 'Pending')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {mp.status === 'pending_verification' && (
                          <>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleMakerPaymentDecision(mp, 'paid')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t(lang, 'मंजूर करा', 'Approve')}</span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleMakerPaymentDecision(mp, 'rejected')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white font-bold cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t(lang, 'नाकारा', 'Reject')}</span>
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Pending Manual UPI Verification Alert List */}
        {pendingUpiPayments.length > 0 && (
          <section className="bg-orange-50 border border-orange-200 rounded-xl p-5 space-y-3">
            <h2 className="font-display text-sm font-bold text-[#9A3412] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {t(
                  lang,
                  `मॅन्युअल UPI पडताळणी प्रलंबित (${pendingUpiPayments.length})`,
                  `Pending Manual UPI Verification (${pendingUpiPayments.length})`
                )}
              </span>
            </h2>
            <div className="space-y-2">
              {pendingUpiPayments.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-orange-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0B1F3A]">
                      {p.orderNumber} · {p.customerName} ({p.customerPhone})
                    </p>
                    <p className="font-mono text-slate-600 mt-0.5">
                      {formatINR(p.amount)} · UTR/Ref: <strong>{p.upiTransactionRef || '—'}</strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleVerifyPendingUpi(p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{t(lang, 'तपासले — Paid करा', 'Verify & Mark Paid')}</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Orders With Outstanding Balance */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              {t(lang, 'बाकी पेमेंट असणाऱ्या ऑर्डर्स', 'Orders with Balance Due')} ({unpaidOrders.length})
            </h2>
          </div>

          {unpaidOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {t(lang, 'सर्व ऑर्डर्सची पेमेंट्स पूर्ण झाली आहेत.', 'All active orders are fully paid.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">{t(lang, 'ऑर्डर', 'Order')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'ग्राहक', 'Customer')}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'एकूण', 'Total')}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'जमा', 'Paid')}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'बाकी', 'Balance')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'स्थिती', 'Status')}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t(lang, 'पेमेंट नोंदवा', 'Record Payment')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {unpaidOrders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-[#0B1F3A]">{o.orderNumber}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-800">{o.customerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{o.customerPhone}</p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(o.totalAmount)}</td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-emerald-700">{formatINR(o.amountPaid)}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[#EA580C]">
                        {formatINR(o.balanceDue)}
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${getPaymentStatusStyle(o.paymentStatus)}`}>
                          {getPaymentStatusLabel(o.paymentStatus, lang)}
                        </span>
                        {o.upiTransactionRef && (
                          <p className="font-mono text-[10px] text-slate-500 mt-0.5">UTR: {o.upiTransactionRef}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openPaymentModal(o, 'cash')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B1F3A] text-white font-semibold hover:bg-[#132E54] cursor-pointer"
                        >
                          <Banknote className="w-3.5 h-3.5" />
                          <span>Cash</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openPaymentModal(o, 'upi')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF] cursor-pointer"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>UPI</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Payment Transaction Ledger */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              {t(lang, 'सर्व पेमेंट व्यवहार (Ledger)', 'Payment Transactions Ledger')}
            </h2>
            <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
              {(['all', 'cash', 'upi'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethodFilter(m)}
                  className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer uppercase ${
                    methodFilter === m ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              {t(lang, 'अद्याप कोणतीही पेमेंट नोंद नाही.', 'No payment records yet.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 px-4 font-semibold">{t(lang, 'दिनांक', 'Date')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'ऑर्डर व ग्राहक', 'Order & Customer')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'पद्धत', 'Method')}</th>
                    <th className="py-2.5 px-3 font-semibold">{t(lang, 'UTR / टीप', 'Reference / Note')}</th>
                    <th className="py-2.5 px-3 font-semibold text-right">{t(lang, 'रक्कम', 'Amount')}</th>
                    <th className="py-2.5 px-4 font-semibold">{t(lang, 'स्थिती', 'Status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {formatDateTime(p.createdAt, lang)}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-mono font-bold text-[#0B1F3A]">{p.orderNumber}</p>
                        <p className="text-[11px] text-slate-600">{p.customerName}</p>
                      </td>
                      <td className="py-3 px-3 font-mono font-bold uppercase text-slate-700">{p.method}</td>
                      <td className="py-3 px-3 text-slate-600">
                        {p.upiTransactionRef && <span className="font-mono font-semibold block">{p.upiTransactionRef}</span>}
                        {p.note && <span className="text-[11px]">{p.note}</span>}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold tabular-nums text-[#0B1F3A]">
                        {formatINR(p.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                            p.status === 'paid' || p.status === 'verified'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-orange-50 text-orange-800 border-orange-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Record Cash / Verified UPI Modal */}
        {activeOrder && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <form
              onSubmit={handleRecordPayment}
              className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl"
            >
              <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
                <div>
                  <h3 className="font-display text-base font-bold">
                    {payMethod === 'cash'
                      ? t(lang, 'रोख पेमेंट नोंदवा (Cash)', 'Record Cash Payment')
                      : t(lang, 'UPI पेमेंट पडताळणी व नोंद', 'Verify & Record UPI Payment')}
                  </h3>
                  <p className="text-xs font-mono text-blue-200">
                    {activeOrder.orderNumber} · {t(lang, 'बाकी', 'Due')}: {formatINR(activeOrder.balanceDue)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveOrder(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPayMethod('cash')}
                    className={`py-2 rounded-lg border font-bold cursor-pointer ${
                      payMethod === 'cash' ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]' : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    Cash (Partial / Full)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayMethod('upi')}
                    className={`py-2 rounded-lg border font-bold cursor-pointer ${
                      payMethod === 'upi' ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]' : 'border-slate-300 text-slate-600'
                    }`}
                  >
                    UPI (Manual Verify)
                  </button>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t(lang, 'मिळालेली रक्कम (₹)', 'Amount Received (₹)')}
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max={activeOrder.balanceDue}
                    required
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-slate-300 rounded-lg"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    {t(lang, 'अंशतः (Partial) पेमेंटसाठी कमी रक्कम टाका — उर्वरित रक्कम बाकी राहील.', 'Enter a smaller amount for partial payment; remaining balance updates automatically.')}
                  </p>
                </div>

                {payMethod === 'upi' && (
                  <div className="space-y-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    {upiQr && (
                      <div className="flex items-center gap-3">
                        <img src={upiQr} alt="UPI QR" className="w-24 h-24 rounded-lg bg-white border border-slate-200 p-1" />
                        <div className="space-y-1">
                          <p className="font-bold text-[#0B1F3A]">{settings.upiId}</p>
                          <p className="text-[11px] text-slate-600">
                            {t(lang, 'बँक / UPI अ‍ॅपवर रक्कम आल्याची खात्री करूनच UTR नोंदवा.', 'Confirm receipt in your UPI app before marking Paid.')}
                          </p>
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {t(lang, 'UPI Transaction / UTR Reference *', 'Verified UPI Transaction / UTR Reference *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={upiRef}
                        onChange={(e) => setUpiRef(e.target.value)}
                        placeholder="e.g. 434512345678"
                        className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {t(lang, 'टीप (ऐच्छिक)', 'Receipt Note (Optional)')}
                  </label>
                  <input
                    type="text"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder={t(lang, 'उदा. रोख काउंटरवर जमा', 'e.g. Received at counter')}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>

                {errorMsg && <p className="text-red-700 font-semibold">{errorMsg}</p>}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveOrder(null)}
                    className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold cursor-pointer"
                  >
                    {t(lang, 'रद्द करा', 'Cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    {t(lang, 'पेमेंट जतन करा व पावती पहा', 'Save Payment & Receipt')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}

        {/* Printable Payment Receipt Modal */}
        {receiptOrder && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between no-print">
                <span className="font-display font-bold text-sm">{t(lang, 'पेमेंट पावती', 'Payment Receipt')}</span>
                <button
                  type="button"
                  onClick={() => setReceiptOrder(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-6 space-y-4 text-xs">
                <div className="text-center border-b border-slate-200 pb-3">
                  <h3 className="font-display text-lg font-extrabold text-[#0B1F3A]">PRINT HUB</h3>
                  <p className="text-slate-600">{lang === 'mr' ? settings.shopNameMr : settings.shopNameEn}</p>
                  <p className="font-mono text-[11px] text-slate-500">+91 {settings.contactPhone}</p>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t(lang, 'ऑर्डर क्र.', 'Order #')}</span>
                    <span className="font-mono font-bold">{receiptOrder.orderNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t(lang, 'ग्राहक', 'Customer')}</span>
                    <span className="font-bold">{receiptOrder.customerName} ({receiptOrder.customerPhone})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{t(lang, 'एकूण बिल', 'Order Total')}</span>
                    <span className="font-mono font-bold">{formatINR(receiptOrder.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>{t(lang, 'जमा रक्कम', 'Amount Paid')}</span>
                    <span className="font-mono font-bold">{formatINR(receiptOrder.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between text-[#EA580C]">
                    <span>{t(lang, 'शिल्लक बाकी', 'Remaining Balance')}</span>
                    <span className="font-mono font-bold">{formatINR(receiptOrder.balanceDue)}</span>
                  </div>
                  {receiptOrder.upiTransactionRef && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">UPI Ref</span>
                      <span className="font-mono">{receiptOrder.upiTransactionRef}</span>
                    </div>
                  )}
                </div>
                <div className="pt-3 flex justify-end gap-2 no-print">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B1F3A] text-white font-bold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t(lang, 'पावती प्रिंट करा', 'Print Receipt')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </PrintHubAdminLayout>
  );
}
