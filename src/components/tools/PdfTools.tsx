import React, { useState } from 'react';
import { Download, FileUp, Trash2, ArrowUp, ArrowDown, Camera, Crop } from 'lucide-react';
import type { Lang, ToolId } from '../../data/catalog';
import { downloadBytes, mergePdfs, splitPdf, watermarkPdf } from '../../utils/mediaTools';
import {
  decodeUploadedDocument,
  DEFAULT_ENHANCE,
  detectDocumentCV,
  exportScannedPagesToPdf,
  loadImageFromDataUrl,
  warpAndEnhanceDocument,
  type QuadCorners,
} from '../../utils/documentScannerCV';
import { CameraCaptureModal, QuadCropModal } from './QuadCropEditor';

interface Props {
  toolId: ToolId;
  lang: Lang;
}

export const PdfTools: React.FC<Props> = ({ toolId, lang }) => {
  if (toolId === 'pdf-merger') return <PdfMergerTool lang={lang} />;
  if (toolId === 'pdf-splitter') return <PdfSplitterTool lang={lang} />;
  if (toolId === 'jpg-to-pdf') return <JpgToPdfTool lang={lang} />;
  if (toolId === 'pdf-watermark') return <PdfWatermarkTool lang={lang} />;
  return null;
};

/* ---------------- 1. PDF Merger ---------------- */
const PdfMergerTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const move = (idx: number, dir: -1 | 1) => {
    const next = [...files];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setFiles(next);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setErr(lang === 'mr' ? 'किमान २ PDF फाईल्स निवडा.' : 'Please select at least 2 PDF files.');
      return;
    }
    setErr('');
    setBusy(true);
    try {
      const bytes = await mergePdfs(files);
      downloadBytes(bytes, 'merged-seva-kendra.pdf');
    } catch {
      setErr(lang === 'mr' ? 'PDF एकत्र करताना त्रुटी आली.' : 'Failed to merge selected PDFs.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <label className="block border border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-600 hover:bg-blue-50/40">
        <input
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
          }}
        />
        <FileUp className="w-6 h-6 mx-auto text-blue-700 mb-2" />
        <p className="text-sm font-semibold text-slate-900">
          {lang === 'mr' ? 'एकत्र करायच्या PDF फाईल्स जोडा (२ किंवा अधिक)' : 'Select PDF Files to Merge (2 or more)'}
        </p>
      </label>

      {files.length > 0 && (
        <ul className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
          {files.map((f, idx) => (
            <li key={`${f.name}-${idx}`} className="flex items-center justify-between gap-4 px-4 py-3 text-sm">
              <div className="min-w-0">
                <span className="font-mono text-xs text-slate-500 mr-2">{idx + 1}.</span>
                <span className="font-medium text-slate-900 truncate">{f.name}</span>
                <span className="ml-2 text-xs font-mono text-slate-500">({(f.size / 1024).toFixed(0)} KB)</span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={() => move(idx, -1)} className="p-1.5 rounded hover:bg-slate-100" aria-label="Move up">
                  <ArrowUp className="w-4 h-4 text-slate-600" />
                </button>
                <button type="button" onClick={() => move(idx, 1)} className="p-1.5 rounded hover:bg-slate-100" aria-label="Move down">
                  <ArrowDown className="w-4 h-4 text-slate-600" />
                </button>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1.5 rounded hover:bg-red-50 text-red-600"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {err && <p className="text-xs text-red-600">{err}</p>}

      <button
        type="button"
        disabled={busy || files.length < 2}
        onClick={handleMerge}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        {busy ? (lang === 'mr' ? 'प्रक्रिया सुरू आहे...' : 'Merging...') : lang === 'mr' ? 'PDF एकत्र करून डाउनलोड करा' : 'Merge & Download PDF'}
      </button>
    </div>
  );
};

/* ---------------- 2. PDF Splitter ---------------- */
const PdfSplitterTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [file, setFile] = useState<File | null>(null);
  const [ranges, setRanges] = useState('1-2');
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const handleSplit = async () => {
    if (!file) return;
    setErr('');
    setStatus('');
    try {
      const res = await splitPdf(file, ranges);
      downloadBytes(res.bytes, `extracted-pages-${file.name}`);
      setStatus(
        lang === 'mr'
          ? `एकूण ${res.total} पानांपैकी ${res.count} पाने यशस्वीरित्या वेगळी काढली.`
          : `Extracted ${res.count} of ${res.total} pages successfully.`
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Error splitting PDF');
    }
  };

  return (
    <div className="space-y-4 max-w-xl">
      <label className="block border border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-600">
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <FileUp className="w-6 h-6 mx-auto text-blue-700 mb-2" />
        <p className="text-sm font-semibold text-slate-900">
          {file ? file.name : lang === 'mr' ? 'PDF फाईल निवडा' : 'Choose PDF File'}
        </p>
      </label>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          {lang === 'mr' ? 'हवी असलेली पाने (उदा. 1-3, 5)' : 'Pages to Extract (e.g., 1-3, 5)'}
        </label>
        <input
          value={ranges}
          onChange={(e) => setRanges(e.target.value)}
          className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white"
        />
      </div>

      {err && <p className="text-xs text-red-600">{err}</p>}
      {status && <p className="text-xs text-emerald-700 font-medium">{status}</p>}

      <button
        type="button"
        disabled={!file}
        onClick={handleSplit}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        {lang === 'mr' ? 'निवडलेली पाने डाउनलोड करा' : 'Extract & Download PDF'}
      </button>
    </div>
  );
};

/* ---------------- 3. JPG / PNG to PDF (with Front & Back Auto-Crop) ---------------- */
interface ScannedPdfPage {
  id: string;
  name: string;
  sideTag: 'FRONT' | 'BACK' | 'PAGE';
  originalUrl: string;
  croppedUrl: string;
  corners: QuadCorners;
  autoCorners: QuadCorners;
  rotation: 0 | 90 | 180 | 270;
}

const JpgToPdfTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [pages, setPages] = useState<ScannedPdfPage[]>([]);
  const [autoCrop, setAutoCrop] = useState(true);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cameraTag, setCameraTag] = useState<'FRONT' | 'BACK' | null>(null);

  const addFiles = async (fileList: File[], sideTag: 'FRONT' | 'BACK' | 'PAGE') => {
    if (fileList.length === 0) return;
    setBusy(true);
    try {
      const added: ScannedPdfPage[] = [];
      for (const file of fileList) {
        const decoded = await decodeUploadedDocument(file, 4);
        for (const p of decoded) {
          const img = await loadImageFromDataUrl(p.dataUrl);
          const cv = detectDocumentCV(img);
          const croppedUrl = autoCrop
            ? warpAndEnhanceDocument(img, cv.corners, 0, DEFAULT_ENHANCE).dataUrl
            : p.dataUrl;
          added.push({
            id: `pdf-pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: decoded.length > 1 ? `${file.name} (P${p.pageIndex})` : file.name,
            sideTag,
            originalUrl: p.dataUrl,
            croppedUrl,
            corners: cv.corners,
            autoCorners: cv.corners,
            rotation: 0,
          });
        }
      }
      setPages((prev) => [...prev, ...added]);
    } finally {
      setBusy(false);
    }
  };

  const movePage = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= pages.length) return;
    const next = [...pages];
    [next[idx], next[target]] = [next[target], next[idx]];
    setPages(next);
  };

  const handleConvert = async () => {
    if (pages.length === 0) return;
    setBusy(true);
    try {
      const bytes = await exportScannedPagesToPdf(pages.map((p) => p.croppedUrl));
      downloadBytes(bytes, 'scanned-documents-a4.pdf');
    } finally {
      setBusy(false);
    }
  };

  const editingPage = pages.find((p) => p.id === editingId) || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={autoCrop}
            onChange={(e) => setAutoCrop(e.target.checked)}
          />
          <span>
            {lang === 'mr'
              ? 'ऑटो-क्रॉप व स्कॅन स्पष्टता (Auto-Crop & Shadow Fix)'
              : 'Auto-Crop Document Edges & Enhance Scan Clarity'}
          </span>
        </label>
        {pages.length > 0 && (
          <button
            type="button"
            onClick={() => setPages([])}
            className="text-xs font-semibold text-red-700 hover:underline"
          >
            {lang === 'mr' ? 'सर्व पाने हटवा' : 'Clear All Pages'}
          </button>
        )}
      </div>

      {/* Dedicated Front & Back + Multi-Image Upload Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2 hover:border-blue-600">
          <p className="text-xs font-bold text-blue-800">
            {lang === 'mr' ? 'पुढील बाजू (FRONT SIDE)' : 'FRONT SIDE'}
          </p>
          <div className="flex justify-center gap-1.5">
            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer hover:bg-blue-800">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const fl = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = '';
                  addFiles(fl, 'FRONT');
                }}
              />
              <FileUp className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'अपलोड' : 'Upload'}
            </label>
            <button
              type="button"
              onClick={() => setCameraTag('FRONT')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Camera className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'कॅमेरा' : 'Cam'}
            </button>
          </div>
        </div>

        <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center space-y-2 hover:border-blue-600">
          <p className="text-xs font-bold text-blue-800">
            {lang === 'mr' ? 'मागील बाजू (BACK SIDE)' : 'BACK SIDE'}
          </p>
          <div className="flex justify-center gap-1.5">
            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-semibold cursor-pointer hover:bg-blue-800">
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const fl = e.target.files ? Array.from(e.target.files) : [];
                  e.target.value = '';
                  addFiles(fl, 'BACK');
                }}
              />
              <FileUp className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'अपलोड' : 'Upload'}
            </label>
            <button
              type="button"
              onClick={() => setCameraTag('BACK')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50"
            >
              <Camera className="w-3.5 h-3.5" />
              {lang === 'mr' ? 'कॅमेरा' : 'Cam'}
            </button>
          </div>
        </div>

        <label className="border border-dashed border-slate-300 rounded-xl p-4 text-center cursor-pointer hover:border-blue-600 flex flex-col items-center justify-center gap-1">
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.webp,.pdf,image/*,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              const fl = e.target.files ? Array.from(e.target.files) : [];
              e.target.value = '';
              addFiles(fl, 'PAGE');
            }}
          />
          <FileUp className="w-5 h-5 text-blue-700" />
          <span className="text-xs font-semibold text-slate-900">
            {lang === 'mr' ? 'अनेक फोटो निवडा (Batch)' : 'Add Multiple Images'}
          </span>
          <span className="text-[11px] text-slate-500">JPG, PNG, WEBP, PDF</span>
        </label>
      </div>

      {pages.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {pages.map((p, i) => (
            <div
              key={p.id}
              className="border border-slate-200 rounded-xl bg-white p-3 space-y-2.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-bold text-blue-800">
                  #{i + 1} · {p.sideTag}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => movePage(i, -1)}
                    className="p-1 rounded hover:bg-slate-100"
                    aria-label="Move up"
                  >
                    <ArrowUp className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => movePage(i, 1)}
                    className="p-1 rounded hover:bg-slate-100"
                    aria-label="Move down"
                  >
                    <ArrowDown className="w-3.5 h-3.5 text-slate-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPages((prev) => prev.filter((item) => item.id !== p.id))}
                    className="p-1 rounded hover:bg-red-50 text-red-600"
                    aria-label="Delete page"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2 flex items-center justify-center h-40">
                <img
                  src={p.croppedUrl}
                  alt={p.name}
                  className="max-h-full max-w-full object-contain bg-white"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 truncate">{p.name}</span>
                <button
                  type="button"
                  onClick={() => setEditingId(p.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-semibold text-slate-800 hover:border-blue-600 shrink-0"
                >
                  <Crop className="w-3 h-3" />
                  {lang === 'mr' ? 'कोपरे' : 'Crop'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={busy || pages.length === 0}
        onClick={handleConvert}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        {busy
          ? lang === 'mr'
            ? 'PDF तयार होत आहे...'
            : 'Processing...'
          : lang === 'mr'
            ? `A4 PDF बनवा व डाउनलोड करा (${pages.length} पाने)`
            : `Convert to A4 PDF (${pages.length} Pages)`}
      </button>

      {editingPage && (
        <QuadCropModal
          lang={lang}
          imageUrl={editingPage.originalUrl}
          initialCorners={editingPage.corners}
          autoCorners={editingPage.autoCorners}
          initialRotation={editingPage.rotation}
          sideLabel={editingPage.sideTag}
          onCancel={() => setEditingId(null)}
          onApply={async (corners, rot) => {
            const targetId = editingPage.id;
            const origUrl = editingPage.originalUrl;
            setEditingId(null);
            const img = await loadImageFromDataUrl(origUrl);
            const warped = warpAndEnhanceDocument(img, corners, rot, DEFAULT_ENHANCE);
            setPages((prev) =>
              prev.map((item) =>
                item.id === targetId
                  ? { ...item, corners, rotation: rot, croppedUrl: warped.dataUrl }
                  : item
              )
            );
          }}
        />
      )}

      {cameraTag && (
        <CameraCaptureModal
          lang={lang}
          sideLabel={cameraTag}
          onClose={() => setCameraTag(null)}
          onCaptureFile={(file) => {
            const tag = cameraTag;
            setCameraTag(null);
            addFiles([file], tag);
          }}
        />
      )}
    </div>
  );
};

/* ---------------- 4. PDF Watermark ---------------- */
const PdfWatermarkTool: React.FC<{ lang: Lang }> = ({ lang }) => {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState('SELF ATTESTED / OFFICE COPY');
  const [opacity, setOpacity] = useState(0.25);

  const handleApply = async () => {
    if (!file) return;
    const bytes = await watermarkPdf(file, text, opacity);
    downloadBytes(bytes, `watermarked-${file.name}`);
  };

  return (
    <div className="space-y-4 max-w-xl">
      <label className="block border border-dashed border-slate-300 rounded-xl p-6 text-center cursor-pointer hover:border-blue-600">
        <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
        <FileUp className="w-6 h-6 mx-auto text-blue-700 mb-2" />
        <p className="text-sm font-semibold text-slate-900">
          {file ? file.name : lang === 'mr' ? 'PDF फाईल निवडा' : 'Choose PDF File'}
        </p>
      </label>

      <div>
        <label className="block text-xs font-medium text-slate-700 mb-1">
          {lang === 'mr' ? 'वॉटरमार्क मजकूर (English ASCII)' : 'Watermark Text'}
        </label>
        <input value={text} onChange={(e) => setText(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white" />
      </div>

      <div>
        <label className="flex justify-between text-xs text-slate-600 mb-1">
          <span>{lang === 'mr' ? 'पारदर्शकता (Opacity)' : 'Opacity'}</span>
          <span className="font-mono">{Math.round(opacity * 100)}%</span>
        </label>
        <input type="range" min={0.1} max={0.6} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" />
      </div>

      <button
        type="button"
        disabled={!file}
        onClick={handleApply}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-50"
      >
        <Download className="w-4 h-4" />
        {lang === 'mr' ? 'वॉटरमार्क लावून डाउनलोड करा' : 'Apply Watermark & Download'}
      </button>
    </div>
  );
};
