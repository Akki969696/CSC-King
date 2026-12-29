import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Lang } from '../../data/catalog';
import { formatINR, t } from '../i18n';
import { calculateFilePrice, calculateOrderPrice } from '../pricing';
import { countPdfPagesClient, formatBytes, validateUploadFile } from '../pdfPreview';
import { uploadPrintHubFile } from '../service';
import { usePrintHub } from '../PrintHubContext';
import { PrintHubShell } from '../components/PrintHubShell';
import type {
  ColorMode,
  DraftUploadFile,
  PageSelectionMode,
  PaperSize,
  PrintSide,
} from '../types';

interface PrintHubUploadPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

export function PrintHubUploadPage({ lang, onChangeLang }: PrintHubUploadPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { pricing, settings, draft, setDraftFiles } = usePrintHub();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const consumedInitialFilesRef = useRef(false);

  const [isDragging, setIsDragging] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [previewItem, setPreviewItem] = useState<DraftUploadFile | null>(null);
  const [uploadingBusy, setUploadingBusy] = useState(false);

  const handleFilesSelected = async (incomingList: FileList | File[]) => {
    setErrorBanner('');
    const incomingArray = Array.from(incomingList);
    if (incomingArray.length === 0) return;

    const maxFiles = settings.maxFilesPerOrder || 15;
    if (draft.files.length + incomingArray.length > maxFiles) {
      setErrorBanner(
        t(
          lang,
          `एका ऑर्डरमध्ये कमाल ${maxFiles} फाईल्स अपलोड करता येतात.`,
          `Maximum ${maxFiles} files allowed per order.`
        )
      );
      return;
    }

    const acceptedDrafts: DraftUploadFile[] = [];
    const errors: string[] = [];

    for (const file of incomingArray) {
      const check = validateUploadFile(file, settings.maxFileSizeMb || 25);
      if (!check.ok) {
        errors.push(lang === 'mr' ? check.errorMr : check.errorEn);
        continue;
      }

      const localId = `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const previewUrl = URL.createObjectURL(file);
      acceptedDrafts.push({
        localId,
        file,
        previewUrl,
        mimeType: check.mimeType,
        totalPages: 1,
        pageCountReady: check.mimeType !== 'application/pdf',
        uploadProgress: 0,
        settings: {
          colorMode: 'bw',
          paperSize: 'A4',
          printSide: 'single',
          copies: 1,
          pageSelection: 'all',
          customPageRange: '',
        },
      });
    }

    if (errors.length > 0) {
      setErrorBanner(errors.join(' '));
    }

    if (acceptedDrafts.length === 0) return;

    setDraftFiles((prev) => [...prev, ...acceptedDrafts]);
    setUploadingBusy(true);

    // Count PDF pages locally AND upload privately to backend with real progress
    for (const item of acceptedDrafts) {
      if (item.mimeType === 'application/pdf') {
        try {
          const count = await countPdfPagesClient(item.file);
          setDraftFiles((prev) =>
            prev.map((f) =>
              f.localId === item.localId
                ? { ...f, totalPages: count, pageCountReady: true }
                : f
            )
          );
        } catch {
          setDraftFiles((prev) =>
            prev.map((f) =>
              f.localId === item.localId
                ? {
                    ...f,
                    pageCountReady: false,
                    pageCountError: t(
                      lang,
                      'PDF पाने मोजता आली नाहीत. फाईल पासवर्ड-मुक्त असल्याची खात्री करा.',
                      'Could not count PDF pages. Ensure file is not corrupted or password-locked.'
                    ),
                  }
                : f
            )
          );
          continue;
        }
      }

      try {
        const uploaded = await uploadPrintHubFile(draft.draftOrderId, item.file, (pct) => {
          setDraftFiles((prev) =>
            prev.map((f) => (f.localId === item.localId ? { ...f, uploadProgress: pct } : f))
          );
        });

        setDraftFiles((prev) =>
          prev.map((f) =>
            f.localId === item.localId
              ? {
                  ...f,
                  totalPages: uploaded.verifiedPageCount,
                  pageCountReady: true,
                  uploadProgress: 100,
                  uploadedFileId: uploaded.fileId,
                  storagePath: uploaded.storagePath,
                }
              : f
          )
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed.';
        setDraftFiles((prev) =>
          prev.map((f) =>
            f.localId === item.localId
              ? { ...f, uploadProgress: 0, pageCountError: msg }
              : f
          )
        );
      }
    }

    setUploadingBusy(false);
  };

  useEffect(() => {
    const state = location.state as { initialFiles?: File[] } | null;
    if (!consumedInitialFilesRef.current && state?.initialFiles && state.initialFiles.length > 0) {
      consumedInitialFilesRef.current = true;
      void handleFilesSelected(state.initialFiles);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  const updateFileSetting = <K extends keyof DraftUploadFile['settings']>(
    localId: string,
    key: K,
    value: DraftUploadFile['settings'][K]
  ) => {
    setDraftFiles((prev) =>
      prev.map((f) =>
        f.localId === localId ? { ...f, settings: { ...f.settings, [key]: value } } : f
      )
    );
  };

  const removeFile = (localId: string) => {
    setDraftFiles((prev) => {
      const target = prev.find((f) => f.localId === localId);
      if (target?.previewUrl.startsWith('blob:')) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.localId !== localId);
    });
    if (previewItem?.localId === localId) setPreviewItem(null);
  };

  const orderEstimate = useMemo(() => {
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

  const allFilesReady =
    draft.files.length > 0 &&
    draft.files.every((f) => Boolean(f.uploadedFileId) && !f.pageCountError) &&
    Boolean(orderEstimate?.valid) &&
    !uploadingBusy;

  return (
    <PrintHubShell lang={lang} onChangeLang={onChangeLang}>
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-10 space-y-8">
        {/* Header Row */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#1D4ED8]">
              {t(lang, 'टप्पा १ / २ · कागदपत्रे व प्रिंट सेटिंग्ज', 'Step 1 of 2 · Upload & Print Settings')}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
              {t(lang, 'डॉक्युमेंट अपलोड करा', 'Upload Your Documents')}
            </h1>
            <p className="text-sm text-slate-600">
              {t(
                lang,
                `PDF, JPG, JPEG किंवा PNG निवडा (प्रति फाईल कमाल ${settings.maxFileSizeMb} MB, जास्तीत जास्त ${settings.maxFilesPerOrder} फाईल्स).`,
                `Select PDF, JPG, JPEG, or PNG files (max ${settings.maxFileSizeMb} MB each, up to ${settings.maxFilesPerOrder} files).`
              )}
            </p>
          </div>
          <div className="text-xs text-slate-500 font-mono">
            {t(lang, 'किमान ऑर्डर शुल्क', 'Minimum order')}: {formatINR(pricing.minimumOrderCharge)}
          </div>
        </div>

        {/* Drag & Drop + Mobile File Picker */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (e.dataTransfer.files?.length) {
              void handleFilesSelected(e.dataTransfer.files);
            }
          }}
          className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors ${
            isDragging
              ? 'border-[#EA580C] bg-orange-50/70'
              : 'border-slate-300 bg-white hover:border-[#1D4ED8]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }
            }}
            className="hidden"
          />

          <div className="max-w-md mx-auto space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0B1F3A] text-white flex items-center justify-center">
              <Upload className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <p className="font-display text-lg font-bold text-[#0B1F3A]">
                {t(lang, 'फाईल येथे ड्रॅग करा किंवा निवडा', 'Drag & drop files here or tap to browse')}
              </p>
              <p className="text-xs text-slate-500">
                {t(
                  lang,
                  'PDF पाने आपोआप मोजली जातात आणि प्रत्येक फाईलसाठी वेगळी प्रिंट सेटिंग्ज देता येतात.',
                  'PDF pages are counted automatically. Configure color, size, sides, and copies per file.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{t(lang, 'फाईल निवडा (PDF / फोटो)', 'Choose Files (PDF / JPG / PNG)')}</span>
            </button>
          </div>
        </div>

        {errorBanner && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
        )}

        {/* Uploaded Files & Per-File Print Settings */}
        {draft.files.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-4">
              {draft.files.map((item, index) => {
                const br = calculateFilePrice(
                  {
                    totalPages: item.totalPages,
                    paperSize: item.settings.paperSize,
                    colorMode: item.settings.colorMode,
                    printSide: item.settings.printSide,
                    copies: item.settings.copies,
                    pageSelection: item.settings.pageSelection,
                    customPageRange: item.settings.customPageRange,
                  },
                  pricing
                );

                return (
                  <article
                    key={item.localId}
                    className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
                  >
                    {/* File Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 overflow-hidden">
                          {item.mimeType === 'application/pdf' ? (
                            <FileText className="w-5 h-5 text-[#1D4ED8]" />
                          ) : (
                            <img
                              src={item.previewUrl}
                              alt={item.file.name}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-sm sm:text-base font-bold text-[#0B1F3A] truncate">
                            {index + 1}. {item.file.name}
                          </h3>
                          <p className="text-xs text-slate-500 font-mono mt-0.5">
                            {item.mimeType === 'application/pdf' ? 'PDF' : 'Image'} ·{' '}
                            {formatBytes(item.file.size)} ·{' '}
                            <span className="text-[#0B1F3A] font-semibold">
                              {item.totalPages} {t(lang, 'पाने', item.totalPages === 1 ? 'page' : 'pages')}
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{t(lang, 'प्रिव्ह्यू', 'Preview')}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFile(item.localId)}
                          aria-label="Remove file"
                          className="p-2 rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Upload Progress Bar */}
                    {item.pageCountError ? (
                      <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                        {item.pageCountError}
                      </div>
                    ) : item.uploadProgress < 100 ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                            {t(lang, 'सुरक्षित अपलोड सुरू आहे...', 'Uploading privately...')}
                          </span>
                          <span className="font-mono">{item.uploadProgress}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#1D4ED8] transition-all"
                            style={{ width: `${item.uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-emerald-700 font-medium inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {t(lang, 'फाईल सुरक्षितपणे अपलोड व पाने सत्यापित झाली', 'Uploaded privately & pages verified')}
                      </p>
                    )}

                    {/* Printing Settings Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 border-t border-slate-100">
                      {/* Color Mode */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {t(lang, 'रंग मोड', 'Color Mode')}
                        </label>
                        <select
                          value={item.settings.colorMode}
                          onChange={(e) =>
                            updateFileSetting(item.localId, 'colorMode', e.target.value as ColorMode)
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg font-medium text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                        >
                          <option value="bw">{t(lang, 'ब्लॅक अँड व्हाईट (B&W)', 'Black & White')}</option>
                          <option value="color">{t(lang, 'रंगीत (Color)', 'Color')}</option>
                        </select>
                      </div>

                      {/* Paper Size */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {t(lang, 'पेपर साईझ', 'Paper Size')}
                        </label>
                        <select
                          value={item.settings.paperSize}
                          onChange={(e) =>
                            updateFileSetting(item.localId, 'paperSize', e.target.value as PaperSize)
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg font-medium text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                        >
                          <option value="A4">A4</option>
                          <option value="Legal">Legal</option>
                        </select>
                      </div>

                      {/* Sides */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {t(lang, 'प्रिंटिंग बाजू', 'Print Side')}
                        </label>
                        <select
                          value={item.settings.printSide}
                          onChange={(e) =>
                            updateFileSetting(item.localId, 'printSide', e.target.value as PrintSide)
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-300 rounded-lg font-medium text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                        >
                          <option value="single">{t(lang, 'सिंगल साईड (Single)', 'Single Side')}</option>
                          <option value="double">{t(lang, 'डबल साईड (Double)', 'Double Side')}</option>
                        </select>
                      </div>

                      {/* Copies */}
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">
                          {t(lang, 'प्रती (Copies)', 'Copies')}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={item.settings.copies}
                          onChange={(e) =>
                            updateFileSetting(
                              item.localId,
                              'copies',
                              Math.max(1, Math.min(200, Number(e.target.value) || 1))
                            )
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg font-semibold text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                        />
                      </div>
                    </div>

                    {/* Page Range Selector (relevant for multi-page PDFs) */}
                    {item.totalPages > 1 && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200">
                          <button
                            type="button"
                            onClick={() => updateFileSetting(item.localId, 'pageSelection', 'all')}
                            className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                              item.settings.pageSelection === 'all'
                                ? 'bg-[#0B1F3A] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {t(lang, `सर्व पाने (1–${item.totalPages})`, `All Pages (1–${item.totalPages})`)}
                          </button>
                          <button
                            type="button"
                            onClick={() => updateFileSetting(item.localId, 'pageSelection', 'custom')}
                            className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                              item.settings.pageSelection === 'custom'
                                ? 'bg-[#0B1F3A] text-white'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {t(lang, 'निवडक पाने (Custom)', 'Custom Range')}
                          </button>
                        </div>

                        {item.settings.pageSelection === 'custom' && (
                          <input
                            type="text"
                            value={item.settings.customPageRange}
                            onChange={(e) =>
                              updateFileSetting(item.localId, 'customPageRange', e.target.value)
                            }
                            placeholder={t(lang, 'उदा. 1-3, 5', 'e.g. 1-3, 5')}
                            className="flex-1 min-w-[160px] px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                          />
                        )}
                      </div>
                    )}

                    {/* Line Item Price Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                      {br.valid ? (
                        <span className="text-slate-600 font-mono tabular-nums">
                          {br.selectedPages} {t(lang, 'पाने', 'pg')} × {item.settings.copies}{' '}
                          {t(lang, 'प्रती', 'copies')} ({br.billableSheets} {t(lang, 'शीट्स', 'sheets')}) ×{' '}
                          {formatINR(br.ratePerPage)}
                        </span>
                      ) : (
                        <span className="text-red-700 font-semibold">{br.error}</span>
                      )}
                      <span className="font-mono text-sm font-bold text-[#0B1F3A] tabular-nums">
                        {formatINR(br.lineTotal)}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Sticky Estimated Price Sidebar */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 space-y-5 lg:sticky lg:top-24">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  {t(lang, 'अंदाजित किंमत तपशील', 'Estimated Order Summary')}
                </h2>
                <p className="text-xs text-slate-500">
                  {t(
                    lang,
                    'अंतिम रक्कम ऑर्डर सबमिट करताना सर्व्हरवर पडताळली जाईल.',
                    'Final total is re-verified on the server at order submission.'
                  )}
                </p>
              </div>

              {orderEstimate && (
                <div className="space-y-2.5 text-sm border-y border-slate-200 py-4">
                  <div className="flex justify-between">
                    <span className="text-slate-600">{t(lang, 'एकूण फाईल्स', 'Total Files')}</span>
                    <span className="font-mono font-semibold tabular-nums">{draft.files.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{t(lang, 'एकूण प्रिंट पाने', 'Total Impressions')}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {orderEstimate.totalPrintablePages}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{t(lang, 'B&W / रंगीत पाने', 'B&W / Color Pages')}</span>
                    <span className="font-mono tabular-nums">
                      {orderEstimate.bwPages} B&W · {orderEstimate.colorPages} Color
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{t(lang, 'उप-एकूण (Subtotal)', 'Subtotal')}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatINR(orderEstimate.subtotal)}
                    </span>
                  </div>
                  {orderEstimate.minimumChargeApplied && (
                    <div className="flex justify-between text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      <span>{t(lang, 'किमान ऑर्डर शुल्क लागू', 'Minimum order charge applied')}</span>
                      <span className="font-mono font-bold tabular-nums">
                        {formatINR(pricing.minimumOrderCharge)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-100">
                    <span className="font-display font-bold text-[#0B1F3A]">
                      {t(lang, 'अंदाजित एकूण', 'Estimated Total')}
                    </span>
                    <span className="font-mono text-xl font-extrabold text-[#EA580C] tabular-nums">
                      {formatINR(orderEstimate.totalAmount)}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={!allFilesReady || !settings.acceptingOrders}
                onClick={() => navigate('/print-hub/order-summary')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>{t(lang, 'पुढे जा — ग्राहक माहिती भरा', 'Continue to Order Summary')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!allFilesReady && draft.files.length > 0 && (
                <p className="text-xs text-slate-500 text-center">
                  {uploadingBusy
                    ? t(lang, 'कृपया फाईल अपलोड पूर्ण होईपर्यंत थांबा...', 'Please wait for file uploads to complete...')
                    : t(lang, 'कृपया त्रुटी असलेली फाईल किंवा पान श्रेणी दुरुस्त करा.', 'Fix any invalid page ranges or failed files above.')}
                </p>
              )}
            </aside>
          </div>
        )}

        {/* Inline PDF / Image Preview Modal */}
        {previewItem && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4"
          >
            <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 shadow-2xl">
              <div className="px-5 py-3.5 bg-[#0B1F3A] text-white flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 min-w-0">
                  {previewItem.mimeType === 'application/pdf' ? (
                    <FileText className="w-4 h-4 text-orange-400 shrink-0" />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-orange-400 shrink-0" />
                  )}
                  <span className="text-sm font-bold truncate">{previewItem.file.name}</span>
                  <span className="text-xs font-mono text-blue-200 shrink-0">
                    ({previewItem.totalPages} {t(lang, 'पाने', 'pages')})
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 bg-slate-100 overflow-auto flex items-center justify-center p-4 min-h-[60vh]">
                {previewItem.mimeType === 'application/pdf' ? (
                  <iframe
                    src={previewItem.previewUrl}
                    title={previewItem.file.name}
                    className="w-full h-[70vh] rounded-lg bg-white border border-slate-200"
                  />
                ) : (
                  <img
                    src={previewItem.previewUrl}
                    alt={previewItem.file.name}
                    className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-sm bg-white"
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
