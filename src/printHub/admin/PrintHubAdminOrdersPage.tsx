import React, { useMemo, useState } from 'react';
import { Download, Eye, Search, X } from 'lucide-react';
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
import { adminUpdateOrder, fetchPrivateDocumentBlob } from '../service';
import { usePrintHub } from '../PrintHubContext';
import type { OrderStatus, PaymentStatus, PrintHubOrder, PrintOrderFileRecord } from '../types';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';
import { usePrintHubAdminData } from './usePrintHubAdminData';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminOrdersPage({ lang, onChangeLang }: Props) {
  const { user } = usePrintHub();
  const { orders, loading, syncing, runSync } = usePrintHubAdminData();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentStatus>('all');
  const [selectedOrder, setSelectedOrder] = useState<PrintHubOrder | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{ file: PrintOrderFileRecord; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && o.paymentStatus !== paymentFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.includes(q)
      );
    });
  }, [orders, search, statusFilter, paymentFilter]);

  const handleStatusChange = async (order: PrintHubOrder, nextStatus: OrderStatus) => {
    setBusy(true);
    try {
      const updated = await adminUpdateOrder(order, {
        status: nextStatus,
        printHistoryEntry: {
          timestamp: new Date().toISOString(),
          action:
            nextStatus === 'accepted'
              ? 'accepted'
              : nextStatus === 'printing'
                ? 'printing_started'
                : nextStatus === 'completed'
                  ? 'completed'
                  : 'cancelled',
          actorEmail: user?.email || 'admin',
        },
      });
      if (selectedOrder?.id === order.id) setSelectedOrder(updated);
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async (order: PrintHubOrder, file: PrintOrderFileRecord) => {
    const { objectUrl } = await fetchPrivateDocumentBlob(order.id, file.fileId);
    setPreviewDoc({ file, url: objectUrl });
  };

  const handleDownload = async (order: PrintHubOrder, file: PrintOrderFileRecord) => {
    const { objectUrl } = await fetchPrivateDocumentBlob(order.id, file.fileId, { download: true });
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = file.originalName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  };

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="सर्व प्रिंट ऑर्डर्स (Orders)"
      titleEn="Order Management"
      onSync={() => void runSync()}
      syncing={syncing}
    >
      <div className="space-y-5">
        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'ऑर्डर नं., नाव किंवा मोबाईल शोधा...', 'Search order #, customer name or phone...')}
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-[#0B1F3A]"
            >
              <option value="all">{t(lang, 'सर्व स्थिती', 'All Statuses')}</option>
              <option value="pending">{t(lang, 'प्रलंबित', 'Pending')}</option>
              <option value="accepted">{t(lang, 'स्वीकारले', 'Accepted')}</option>
              <option value="printing">{t(lang, 'प्रिंटिंग', 'Printing')}</option>
              <option value="completed">{t(lang, 'पूर्ण', 'Completed')}</option>
              <option value="cancelled">{t(lang, 'रद्द', 'Cancelled')}</option>
            </select>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentStatus)}
              className="px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-lg text-[#0B1F3A]"
            >
              <option value="all">{t(lang, 'सर्व पेमेंट्स', 'All Payments')}</option>
              <option value="unpaid">{t(lang, 'बाकी', 'Unpaid')}</option>
              <option value="pending_verification">{t(lang, 'UPI पडताळणी बाकी', 'Pending UPI Check')}</option>
              <option value="partial">{t(lang, 'अंशतः भरले', 'Partial')}</option>
              <option value="paid">{t(lang, 'पूर्ण भरले', 'Paid')}</option>
            </select>
          </div>
        </div>

        {/* Orders Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {t(lang, 'ऑर्डर्स लोड होत आहेत...', 'Loading orders...')}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {t(lang, 'निवडलेल्या फिल्टरनुसार कोणतीही ऑर्डर आढळली नाही.', 'No matching orders found.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-3 px-4 font-semibold">{t(lang, 'ऑर्डर नं. व वेळ', 'Order & Date')}</th>
                    <th className="py-3 px-3 font-semibold">{t(lang, 'ग्राहक', 'Customer')}</th>
                    <th className="py-3 px-3 font-semibold text-right">{t(lang, 'फाईल / पाने', 'Files / Pages')}</th>
                    <th className="py-3 px-3 font-semibold text-right">{t(lang, 'एकूण / बाकी', 'Total / Due')}</th>
                    <th className="py-3 px-3 font-semibold">{t(lang, 'स्थिती', 'Status')}</th>
                    <th className="py-3 px-3 font-semibold">{t(lang, 'पेमेंट', 'Payment')}</th>
                    <th className="py-3 px-4 font-semibold text-right">{t(lang, 'कृती', 'Actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-[#0B1F3A]">{o.orderNumber}</p>
                        <p className="text-[11px] text-slate-500">{formatDateTime(o.createdAt, lang)}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-slate-800">{o.customerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{o.customerPhone}</p>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                        {o.files.length}f · {o.totalPrintablePages}p
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        <p className="font-bold text-[#0B1F3A]">{formatINR(o.totalAmount)}</p>
                        {o.balanceDue > 0 && (
                          <p className="text-[11px] text-[#EA580C]">
                            {t(lang, 'बाकी', 'Due')}: {formatINR(o.balanceDue)}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <select
                          disabled={busy}
                          value={o.status}
                          onChange={(e) => void handleStatusChange(o, e.target.value as OrderStatus)}
                          className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${getStatusStyle(o.status)}`}
                        >
                          <option value="pending">{getStatusLabel('pending', lang)}</option>
                          <option value="accepted">{getStatusLabel('accepted', lang)}</option>
                          <option value="printing">{getStatusLabel('printing', lang)}</option>
                          <option value="completed">{getStatusLabel('completed', lang)}</option>
                          <option value="cancelled">{getStatusLabel('cancelled', lang)}</option>
                        </select>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${getPaymentStatusStyle(o.paymentStatus)}`}>
                          {getPaymentStatusLabel(o.paymentStatus, lang)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(o)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer"
                        >
                          {t(lang, 'तपशील पहा', 'Inspect')}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Order Detail Modal */}
        {selectedOrder && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold font-mono">{selectedOrder.orderNumber}</h2>
                  <p className="text-xs text-blue-200">
                    {selectedOrder.customerName} · {selectedOrder.customerPhone}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-5 text-xs">
                {selectedOrder.notes && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                    <strong>{t(lang, 'सूचना', 'Customer Notes')}:</strong> {selectedOrder.notes}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="font-bold text-[#0B1F3A]">{t(lang, 'अपलोड केलेल्या फाईल्स', 'Order Documents')}</p>
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                    {selectedOrder.files.map((f) => (
                      <div key={f.fileId} className="p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[#0B1F3A] truncate">{f.originalName}</p>
                          <p className="font-mono text-slate-500">
                            {f.paperSize} · {f.colorMode.toUpperCase()} · {f.printSide} · {f.selectedPages}p × {f.copies} · {formatINR(f.lineTotal)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handlePreview(selectedOrder, f)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-[#1D4ED8] hover:bg-blue-50 font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t(lang, 'प्रिव्ह्यू', 'Preview')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDownload(selectedOrder, f)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{t(lang, 'डाउनलोड', 'Download')}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Printing History */}
                <div className="space-y-2">
                  <p className="font-bold text-[#0B1F3A]">{t(lang, 'प्रिंटिंग इतिहास', 'Printing History')}</p>
                  {selectedOrder.printHistory.length === 0 ? (
                    <p className="text-slate-500">{t(lang, 'अद्याप कोणतीही प्रिंट कृती नोंदवलेली नाही.', 'No print actions recorded yet.')}</p>
                  ) : (
                    <ul className="space-y-1.5 border border-slate-200 rounded-xl p-3 bg-slate-50">
                      {selectedOrder.printHistory.map((h, i) => (
                        <li key={`${h.timestamp}-${i}`} className="flex flex-wrap justify-between gap-2 font-mono text-[11px]">
                          <span className="font-semibold text-[#0B1F3A]">
                            {h.action} {h.note ? `— ${h.note}` : ''}
                          </span>
                          <span className="text-slate-500">
                            {h.actorEmail} · {formatDateTime(h.timestamp, lang)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {previewDoc && (
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-[60] bg-slate-950/80 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="px-5 py-3 bg-[#0B1F3A] text-white flex items-center justify-between">
                <span className="text-sm font-bold truncate">{previewDoc.file.originalName}</span>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewDoc.url);
                    setPreviewDoc(null);
                  }}
                  className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 bg-slate-100 p-4 flex items-center justify-center min-h-[65vh]">
                {previewDoc.file.mimeType === 'application/pdf' ? (
                  <iframe src={previewDoc.url} title={previewDoc.file.originalName} className="w-full h-[70vh] rounded-lg bg-white" />
                ) : (
                  <img src={previewDoc.url} alt={previewDoc.file.originalName} className="max-w-full max-h-[70vh] object-contain rounded-lg bg-white" />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </PrintHubAdminLayout>
  );
}
