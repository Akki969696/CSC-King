import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CreditCard,
  Crop,
  FileScan,
  Layers,
  ScanLine,
  ShieldCheck,
} from 'lucide-react';
import type { Lang } from '../data/catalog';
import { UniversalDocumentScanner } from '../components/tools/UniversalDocumentScanner';
import { IdCardFrontBackStudio } from '../components/tools/IdCardFrontBackStudio';

type AutoCropTab = 'single' | 'multiple' | 'id-card';

interface DocumentAutoCropPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onSendToPvcPrint: (frontUrl?: string, backUrl?: string) => void;
}

export const DocumentAutoCropPage: React.FC<DocumentAutoCropPageProps> = ({
  lang,
  onChangeLang,
  onSendToPvcPrint,
}) => {
  const [activeTab, setActiveTab] = useState<AutoCropTab>('single');

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const modeCards: {
    id: AutoCropTab;
    icon: React.ReactNode;
    titleEn: string;
    titleMr: string;
    descEn: string;
    descMr: string;
  }[] = [
    {
      id: 'single',
      icon: <FileScan className="w-5 h-5" />,
      titleEn: 'Single Document Auto Crop',
      titleMr: 'Single Document Auto Crop',
      descEn: 'Smart 4-corner edge detection, perspective fix, shadow removal & A4 print',
      descMr: 'एकच कागदपत्र ऑटो-क्रॉप, स्मार्ट सावली काढणे व A4 प्रिंट',
    },
    {
      id: 'multiple',
      icon: <Layers className="w-5 h-5" />,
      titleEn: 'Multiple Document Auto Crop',
      titleMr: 'Multiple Document Auto Crop',
      descEn: 'Batch upload multiple documents, clean edges/shadows & export combined PDF',
      descMr: 'अनेक कागदपत्रे एकाच वेळी ऑटो-क्रॉप व एकत्रित A4 PDF',
    },
    {
      id: 'id-card',
      icon: <CreditCard className="w-5 h-5" />,
      titleEn: 'ID Card Front & Back',
      titleMr: 'ID Card Front & Back',
      descEn: 'Front & Back Aadhaar/PAN/Voter ID/DL on one white A4 sheet (PDF, JPG & Print)',
      descMr: 'आधार/पॅन/मतदार कार्ड Front व Back एकाच A4 पानावर (PDF/JPG/प्रिंट)',
    },
  ];

  return (
    <div className="aurora-canvas text-[#0A1931] min-h-screen flex flex-col">
      {/* Ambient Aurora Morphism Light Mesh (GPU-Light Pure Radial Gradients) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print">
        <div
          className="aurora-orb-a absolute -top-36 -left-24 w-[48rem] h-[48rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(13,71,161,0.16) 0%, rgba(56,132,255,0.14) 42%, transparent 70%)',
          }}
        />
        <div
          className="aurora-orb-b absolute top-16 -right-32 w-[44rem] h-[44rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(224,163,20,0.16) 0%, rgba(13,71,161,0.12) 44%, transparent 70%)',
          }}
        />
        <div
          className="aurora-orb-c absolute -bottom-44 left-1/3 w-[50rem] h-[46rem] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(158,192,250,0.36) 0%, rgba(224,163,20,0.10) 46%, transparent 72%)',
          }}
        />
      </div>

      {/* Dedicated Top Navigation Header */}
      <header className="sticky top-0 z-40 aurora-header no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#0A3282] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{lang === 'mr' ? 'डॅशबोर्डकडे परत' : 'Back to Dashboard'}</span>
            </Link>

            <div className="hidden sm:flex items-center gap-2 min-w-0 pl-2 border-l border-[#CBD8EE]/80">
              <div className="w-8 h-8 rounded-lg bg-[#0A3282] text-[#EEF4FF] flex items-center justify-center shrink-0">
                <ScanLine className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-extrabold tracking-tight text-[#061A40] truncate">
                  DOCUMENT AUTO CROP
                </p>
                <p className="text-[11px] text-[#5B6E8C] truncate">
                  {lang === 'mr'
                    ? 'CSC King, रणदिवेवाडी'
                    : 'CSC King, Randivewadi'}
                </p>
              </div>
            </div>
          </div>

          <div
            className="inline-flex items-center p-1 aurora-segmented rounded-xl shrink-0"
            role="group"
            aria-label="Language switch"
          >
            <button
              type="button"
              onClick={() => onChangeLang('mr')}
              className={`glass-spotlight px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'mr'
                  ? 'bg-[#0A3282] text-[#EEF4FF] shadow-sm'
                  : 'text-[#334563] hover:text-[#061A40]'
              }`}
            >
              <span>मराठी</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`glass-spotlight px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                lang === 'en'
                  ? 'bg-[#0A3282] text-[#EEF4FF] shadow-sm'
                  : 'text-[#334563] hover:text-[#061A40]'
              }`}
            >
              <span>English</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Dedicated Document Auto Crop Studio */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        {/* Page Title & Feature Highlights */}
        <section className="no-print aurora-glass rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0A3282]">
              <Crop className="w-4 h-4" />
              <span>
                {lang === 'mr'
                  ? 'स्वतंत्र डॉक्युमेंट ऑटो-क्रॉप व ID कार्ड स्टुडिओ'
                  : 'Smart Edge Detection · Shadow Removal · ID Card A4 Studio'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#061A40]">
              {lang === 'mr'
                ? 'DOCUMENT AUTO CROP — प्रगत स्मार्ट स्कॅनर'
                : 'DOCUMENT AUTO CROP — Advanced Document Scanner'}
            </h1>
            <p className="text-xs sm:text-sm text-[#334563] leading-relaxed">
              {lang === 'mr'
                ? 'स्मार्ट ४-कोपरे एज डिटेक्शन, ऑटो सावली काढणे (Shadow Removal) आणि ID Card Front & Back A4 प्रिंट लेआउट — थेट ब्राउझरमध्ये १००% सुरक्षित.'
                : 'Automatic 4-corner smart edge detection, shadow removal with Before/After preview, and Front & Back ID card A4 print studio — 100% local in your browser.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#EEF4FF]/90 border border-[#E0A314]/60 text-xs font-semibold text-[#061A40]">
              <ShieldCheck className="w-4 h-4 text-[#0A3282] shrink-0" />
              <span>
                {lang === 'mr' ? '१००% लोकल व जाहिरात-मुक्त' : '100% Private & Ad-Free'}
              </span>
            </div>
          </div>
        </section>

        {/* MAIN SCREEN 3 SEPARATE FEATURE OPTIONS */}
        <section
          aria-label={lang === 'mr' ? 'स्कॅनर मोड निवडा' : 'Select Auto Crop Mode'}
          className="no-print grid grid-cols-1 md:grid-cols-3 gap-3.5"
        >
          {modeCards.map((card) => {
            const isActive = activeTab === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setActiveTab(card.id)}
                className={`glass-spotlight text-left rounded-2xl p-4 sm:p-5 transition-all cursor-pointer flex items-start gap-3.5 ${
                  isActive
                    ? 'glass-spotlight-primary shadow-lg ring-2 ring-[#E0A314]/60'
                    : 'glass-spotlight-surface text-[#061A40]'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    isActive
                      ? 'bg-white/15 text-[#EEF4FF] border border-white/25'
                      : 'bg-[#0A3282] text-[#EEF4FF]'
                  }`}
                >
                  {card.icon}
                </div>
                <div className="min-w-0 space-y-1">
                  <p
                    className={`font-display text-sm sm:text-base font-extrabold tracking-tight ${
                      isActive ? 'text-white' : 'text-[#061A40]'
                    }`}
                  >
                    {lang === 'mr' ? card.titleMr : card.titleEn}
                  </p>
                  <p
                    className={`text-xs leading-snug ${
                      isActive ? 'text-[#DCE8FF]' : 'text-[#334563]'
                    }`}
                  >
                    {lang === 'mr' ? card.descMr : card.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </section>

        {/* Active Tool Workspace (All Previews on Same Page) */}
        <section
          id="tool-workspace"
          className="aurora-glass-strong rounded-3xl p-4 sm:p-6 md:p-7 print:bg-white print:p-0 print:border-0 print:shadow-none"
        >
          {activeTab === 'single' && (
            <UniversalDocumentScanner
              key="single-scanner"
              lang={lang}
              workspaceMode="single"
              onSendToPvcPrint={onSendToPvcPrint}
            />
          )}
          {activeTab === 'multiple' && (
            <UniversalDocumentScanner
              key="multiple-scanner"
              lang={lang}
              workspaceMode="multiple"
              onSendToPvcPrint={onSendToPvcPrint}
            />
          )}
          {activeTab === 'id-card' && (
            <IdCardFrontBackStudio
              key="id-card-studio"
              lang={lang}
              onSendToPvcPrint={onSendToPvcPrint}
            />
          )}
        </section>

        {/* Bottom Back Navigation */}
        <div className="flex justify-center pt-2 no-print">
          <Link
            to="/"
            className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-[#061A40] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#0A3282]" />
            <span>{lang === 'mr' ? 'मुख्य डॅशबोर्डवर परत जा' : 'Back to Dashboard'}</span>
          </Link>
        </div>
      </main>
    </div>
  );
};
