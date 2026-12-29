import React, { Suspense, lazy } from 'react';
import { ArrowLeft } from 'lucide-react';
import { TOOLS, type Lang, type RateItem, type ToolId } from '../data/catalog';
import type { PvcCardPreset, TransferredCardImages } from './tools/PhotoPrintTools';

const PhotoPrintTools = lazy(() =>
  import('./tools/PhotoPrintTools').then((m) => ({ default: m.PhotoPrintTools }))
);
const PdfTools = lazy(() =>
  import('./tools/PdfTools').then((m) => ({ default: m.PdfTools }))
);
const DocumentTools = lazy(() =>
  import('./tools/DocumentTools').then((m) => ({ default: m.DocumentTools }))
);
const BillingCalcTools = lazy(() =>
  import('./tools/BillingCalcTools').then((m) => ({ default: m.BillingCalcTools }))
);

interface Props {
  activeTool: ToolId;
  cardPreset?: PvcCardPreset;
  scannedCardTransfer?: TransferredCardImages | null;
  lang: Lang;
  rates: RateItem[];
  onSaveRates: (rates: RateItem[]) => void;
  onSelectTool: (id: ToolId) => void;
  onClose: () => void;
}

export const ToolWorkspace: React.FC<Props> = ({
  activeTool,
  cardPreset = 'general',
  scannedCardTransfer = null,
  lang,
  rates,
  onSaveRates,
  onSelectTool,
  onClose,
}) => {
  const tool = TOOLS.find((t) => t.id === activeTool) || TOOLS[0];

  return (
    <section
      id="tool-workspace"
      className="aurora-glass-strong rounded-3xl p-6 md:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#CBD8EE]/80 no-print">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onClose}
            className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#0A3282] mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{lang === 'mr' ? 'सर्व टूल्स यादीकडे परत' : 'Back to All Tools'}</span>
          </button>
          <h2 className="text-xl md:text-2xl font-bold text-[#061A40]">
            {lang === 'mr' ? tool.nameMr : tool.nameEn}
          </h2>
          <p className="text-sm text-[#334563]">{lang === 'mr' ? tool.descMr : tool.descEn}</p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="quick-tool-switch" className="text-xs font-medium text-[#5B6E8C] whitespace-nowrap">
            {lang === 'mr' ? 'टूल बदला:' : 'Switch Tool:'}
          </label>
          <select
            id="quick-tool-switch"
            value={activeTool}
            onChange={(e) => onSelectTool(e.target.value as ToolId)}
            className="px-3 py-2 text-xs font-medium border border-[#CBD8EE] rounded-xl bg-white/90 text-[#0A1931] max-w-[240px] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
          >
            {TOOLS.map((t) => (
              <option key={t.id} value={t.id}>
                {lang === 'mr' ? t.nameMr : t.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-center text-sm font-medium text-[#334563]">
            {lang === 'mr' ? 'टूल लोड होत आहे...' : 'Loading tool...'}
          </div>
        }
      >
        <div>
          {(activeTool === 'photo-resizer' ||
            activeTool === 'passport-studio' ||
            activeTool === 'name-date-photo' ||
            activeTool === 'photo-sign-joiner' ||
            activeTool === 'pvc-card-print') && (
            <PhotoPrintTools
              toolId={activeTool}
              lang={lang}
              cardPreset={cardPreset}
              transferredCard={scannedCardTransfer}
            />
          )}
          {(activeTool === 'pdf-merger' ||
            activeTool === 'pdf-splitter' ||
            activeTool === 'jpg-to-pdf' ||
            activeTool === 'pdf-watermark') && <PdfTools toolId={activeTool} lang={lang} />}
          {(activeTool === 'application-generator' || activeTool === 'affidavit-format') && (
            <DocumentTools toolId={activeTool} lang={lang} />
          )}
          {(activeTool === 'invoice-receipt' ||
            activeTool === 'rate-list' ||
            activeTool === 'age-calculator' ||
            activeTool === 'emi-calculator' ||
            activeTool === 'qr-whatsapp') && (
            <BillingCalcTools
              toolId={activeTool}
              lang={lang}
              rates={rates}
              onSaveRates={onSaveRates}
            />
          )}
        </div>
      </Suspense>
    </section>
  );
};
