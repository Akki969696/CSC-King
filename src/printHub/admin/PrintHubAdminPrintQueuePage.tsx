import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Eye,
  Flag,
  Play,
  Printer,
  X,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import {
  formatDateTime,
  formatINR,
  getPaymentStatusLabel,
  getStatusLabel,
  getStatusStyle,
  t,
} from '../i18n';
import { adminUpdateOrder, fetchPrivateDocumentBlob } from '../service';
import { usePrintHub } from '../PrintHubContext';
import type { PrintHubOrder, PrintOrderFileRecord } from '../types';
import { PrintHubAdminLayout } from './PrintHubAdminLayout';
import { usePrintHubAdminData } from './usePrintHubAdminData';

interface Props {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubAdminPrintQueuePage({ lang, onChangeLang }: Props) {
  const { user } = usePrintHub();
  const { orders, loading, syncing, runSync } = usePrintHubAdminData();

  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [previewState, setPreviewState] = useState<{
    order: PrintHubOrder;
    file: PrintOrderFileRecord;
    objectUrl: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (previewState?.objectUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewState.objectUrl);
      }
    };
  }, [previewState]);

  // Strict FIFO Print Queue: Urgent priority first, then oldest createdAt ascending
  const queueOrders = useMemo(() => {
    return orders
      .filter((o) => o.status === 'pending' || o.status === 'accepted' || o.status === 'printing')
      .sort((a, b) => {
        if (a.priority !== b.priority) return a.priority === 'urgent' ? -1 : 1;
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [orders]);

  const handleStatusTransition = async (
    order: PrintHubOrder,
    status: PrintHubOrder['status'],
    historyAction: 'accepted' | 'printing_started' | 'completed' | 'cancelled'
  ) => {
    setBusyOrderId(order.id);
    setActionError('');
    try {
      await adminUpdateOrder(order, {
        status,
        printHistoryEntry: {
          timestamp: new Date().toISOString(),
          action: historyAction,
          actorEmail: user?.email || 'admin',
        },
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleTogglePriority = async (order: PrintHubOrder) => {
    setBusyOrderId(order.id);
    setActionError('');
    try {
      await adminUpdateOrder(order, {
        priority: order.priority === 'urgent' ? 'normal' : 'urgent',
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update priority.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handlePreviewFile = async (order: PrintHubOrder, file: PrintOrderFileRecord) => {
    setActionError('');
    try {
      const { objectUrl } = await fetchPrivateDocumentBlob(order.id, file.fileId);
      setPreviewState({ order, file, objectUrl });
      void adminUpdateOrder(order, {
        printHistoryEntry: {
          timestamp: new Date().toISOString(),
          action: 'previewed',
          actorEmail: user?.email || 'admin',
          fileId: file.fileId,
        },
      }).catch(() => {});
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not load document preview.');
    }
  };

  const handleDownloadFile = async (order: PrintHubOrder, file: PrintOrderFileRecord) => {
    setActionError('');
    try {
      const { objectUrl } = await fetchPrivateDocumentBlob(order.id, file.fileId, { download: true });
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = file.originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      void adminUpdateOrder(order, {
        printHistoryEntry: {
          timestamp: new Date().toISOString(),
          action: 'downloaded',
          actorEmail: user?.email || 'admin',
          fileId: file.fileId,
        },
      }).catch(() => {});
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not download file.');
    }
  };

  /**
   * Opens the browser's native Print Dialog cleanly using a hidden iframe for PDF/Image blobs.
   * Explicitly manual shopkeeper printing (no silent browser printing claims).
   */
  const handleManualPrint = async (order: PrintHubOrder, file: PrintOrderFileRecord) => {
    setActionError('');
    try {
      const { objectUrl } = await fetchPrivateDocumentBlob(order.id, file.fileId);

      // Move to printing state & log print dialog trigger
      await adminUpdateOrder(order, {
        status: order.status === 'pending' || order.status === 'accepted' ? 'printing' : order.status,
        printHistoryEntry: {
          timestamp: new Date().toISOString(),
          action: 'print_dialog_opened',
          actorEmail: user?.email || 'admin',
          fileId: file.fileId,
          note: `${file.originalName} (${file.paperSize}, ${file.colorMode}, ${file.printSide}, ${file.copies} copies)`,
        },
      });

      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';

      if (file.mimeType === 'application/pdf') {
        iframe.src = objectUrl;
        iframe.onload = () => {
          try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
          } catch {
            // Fallback: open preview modal so operator can click browser print
            setPreviewState({ order, file, objectUrl });
          }
          setTimeout(() => {
            iframe.remove();
            URL.revokeObjectURL(objectUrl);
          }, 60_000);
        };
        document.body.appendChild(iframe);
      } else {
        document.body.appendChild(iframe);
        const doc = iframe.contentDocument;
        if (doc) {
          doc.open();
          doc.write(
            `<!doctype html><html><head><style>@page{margin:8mm;}body{margin:0;display:flex;align-items:center;justify-content:center;}img{max-width:100%;max-height:96vh;object-fit:contain;}</style></head><body><img id="pimg" src="${objectUrl}" /></body></html>`
          );
          doc.close();
          const img = doc.getElementById('pimg') as HTMLImageElement | null;
          if (img) {
            img.onload = () => {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
              setTimeout(() => {
                iframe.remove();
                URL.revokeObjectURL(objectUrl);
              }, 60_000);
            };
          }
        }
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to prepare file for printing.');
    }
  };

  return (
    <PrintHubAdminLayout
      lang={lang}
      onChangeLang={onChangeLang}
      titleMr="मॅन्युअल प्रिंट क्यू (FIFO Print Queue)"
      titleEn="Manual Print Queue (FIFO)"
      onSync={() => void runSync()}
      syncing={syncing}
    >
      <div className="space-y-5">
        {/* Manual Print Workflow Banner */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-[#0B1F3A]">
              {t(
                lang,
                'दुकानदार-नियंत्रित मॅन्युअल प्रिंटिंग रांग (FIFO — आधी आलेली ऑर्डर आधी)',
                'Shopkeeper-Controlled Manual Print Queue (FIFO — Urgent First, Then Oldest First)'
              )}
            </p>
            <p className="text-slate-600">
              {t(
                lang,
                'कार्यपद्धती: ऑर्डर स्वीकारा → फाईल प्रिव्ह्यू करा → Print बटणावर क्लिक करून ब्राउझर प्रिंट डायलॉगद्वारे प्रिंट काढा → पूर्ण (Completed) चिन्हांकित करा.',
                'Workflow: Accept Order → Preview File → Click Print to open your browser Print Dialog → Print on your connected printer → Mark Completed.'
              )}
            </p>
          </div>
          <span className="font-mono font-bold text-[#1D4ED8] tabular-nums">
            {queueOrders.length} {t(lang, 'रांगेत सक्रिय', 'Active in Queue')}
          </span>
        </div>

        {actionError && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
            {t(lang, 'प्रिंट क्यू लोड होत आहे...', 'Loading print queue...')}
          </div>
        ) : queueOrders.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
            <Printer className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="font-display text-base font-bold text-[#0B1F3A]">
              {t(lang, 'प्रिंट रांग सध्या मोकळी आहे', 'Print Queue is Clear')}
            </p>
            <p className="text-xs text-slate-500">
              {t(
                lang,
                'सर्व प्रलंबित, स्वीकारलेल्या आणि सुरू असलेल्या प्रिंट ऑर्डर्स येथे क्रमाने दिसतील.',
                'All Pending, Accepted, and Printing orders will appear here in FIFO order.'
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {queueOrders.map((order, idx) => {
              const isBusy = busyOrderId === order.id;
              return (
                <article
                  key={order.id}
                  className={`bg-white border rounded-2xl p-5 space-y-4 ${
                    order.priority === 'urgent' ? 'border-[#EA580C]' : 'border-slate-200'
                  }`}
                >
                  {/* Order Top Row */}
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                        <h2 className="font-display text-lg font-extrabold font-mono text-[#0B1F3A]">
                          {order.orderNumber}
                        </h2>
                        <span className={`px-2.5 py-0.5 rounded border text-xs font-bold ${getStatusStyle(order.status)}`}>
                          {getStatusLabel(order.status, lang)}
                        </span>
                        {order.priority === 'urgent' && (
                          <span className="px-2 py-0.5 rounded bg-orange-100 text-[#C2410C] text-[11px] font-bold">
                            {t(lang, 'तातडीची (Urgent)', 'URGENT')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">
                        <span className="font-bold text-slate-800">{order.customerName}</span> ·{' '}
                        <span className="font-mono">{order.customerPhone}</span> ·{' '}
                        <span>{formatDateTime(order.createdAt, lang)}</span> ·{' '}
                        <span className="font-mono font-bold text-[#0B1F3A]">{formatINR(order.totalAmount)}</span>{' '}
                        ({getPaymentStatusLabel(order.paymentStatus, lang)})
                      </p>
                      {order.notes && (
                        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 inline-block mt-1">
                          {t(lang, 'ग्राहक सूचना', 'Note')}: {order.notes}
                        </p>
                      )}
                    </div>

                    {/* Workflow Action Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleTogglePriority(order)}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          order.priority === 'urgent'
                            ? 'bg-orange-50 border-orange-300 text-[#C2410C]'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>{order.priority === 'urgent' ? t(lang, 'सामान्य करा', 'Set Normal') : t(lang, 'तातडीची करा', 'Mark Urgent')}</span>
                      </button>

                      {order.status === 'pending' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusTransition(order, 'accepted', 'accepted')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{t(lang, 'ऑर्डर स्वीकारा', 'Accept Order')}</span>
                        </button>
                      )}

                      {(order.status === 'accepted' || order.status === 'pending') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusTransition(order, 'printing', 'printing_started')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B1F3A] hover:bg-[#132E54] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>{t(lang, 'प्रिंटिंग सुरू करा', 'Start Printing')}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusTransition(order, 'completed', 'completed')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t(lang, 'पूर्ण झाले', 'Mark Completed')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Per-File Print Cards */}
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {order.files.map((file) => (
                      <div
                        key={file.fileId}
                        className="p-3.5 bg-slate-50/70 flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <p className="text-sm font-bold text-[#0B1F3A] truncate">{file.originalName}</p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-600">
                            <span>{t(lang, 'साईझ', 'Size')}: <strong>{file.paperSize}</strong></span>
                            <span>·</span>
                            <span>
                              {t(lang, 'रंग', 'Mode')}:{' '}
                              <strong className={file.colorMode === 'color' ? 'text-[#EA580C]' : 'text-[#0B1F3A]'}>
                                {file.colorMode === 'color' ? 'COLOR' : 'B&W'}
                              </strong>
                            </span>
                            <span>·</span>
                            <span>{t(lang, 'बाजू', 'Side')}: <strong>{file.printSide === 'double' ? 'Double' : 'Single'}</strong></span>
                            <span>·</span>
                            <span>{t(lang, 'पाने', 'Pages')}: <strong>{file.selectedPages}/{file.totalPages}</strong></span>
                            {file.pageSelection === 'custom' && file.customPageRange && (
                              <>
                                <span>·</span>
                                <span className="text-[#1D4ED8] font-bold">Range: {file.customPageRange}</span>
                              </>
                            )}
                            <span>·</span>
                            <span>{t(lang, 'प्रती', 'Copies')}: <strong>{file.copies}</strong></span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => void handlePreviewFile(order, file)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            <span>{t(lang, 'प्रिव्ह्यू', 'Preview')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDownloadFile(order, file)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{t(lang, 'डाउनलोड', 'Download')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleManualPrint(order, file)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{t(lang, 'प्रिंट करा (Print)', 'Print File')}</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Authenticated Private Document Preview Modal */}
        {previewState && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
              <div className="px-5 py-3.5 bg-[#0B1F3A] text-white flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">
                    {previewState.order.orderNumber} — {previewState.file.originalName}
                  </p>
                  <p className="text-xs font-mono text-blue-200">
                    {previewState.file.paperSize} · {previewState.file.colorMode.toUpperCase()} ·{' '}
                    {previewState.file.printSide} · {previewState.file.copies} copies ·{' '}
                    {previewState.file.pageSelection === 'custom'
                      ? `Range ${previewState.file.customPageRange}`
                      : `All ${previewState.file.totalPages} pages`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleManualPrint(previewState.order, previewState.file)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{t(lang, 'प्रिंट डायलॉग उघडा', 'Open Print Dialog')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewState(null)}
                    className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 bg-slate-100 p-4 flex items-center justify-center min-h-[65vh]">
                {previewState.file.mimeType === 'application/pdf' ? (
                  <iframe
                    src={previewState.objectUrl}
                    title={previewState.file.originalName}
                    className="w-full h-[74vh] rounded-lg bg-white border border-slate-200"
                  />
                ) : (
                  <img
                    src={previewState.objectUrl}
                    alt={previewState.file.originalName}
                    className="max-w-full max-h-[74vh] object-contain rounded-lg bg-white"
                  />
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </PrintHubAdminLayout>
  );
}
