import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  CreditCard,
  Crop,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Layers,
  MapPin,
  Phone,
  Printer,
  Receipt,
  ScanLine,
  Search,
  Sparkles,
  Star,
  Clock,
  User,
} from 'lucide-react';
import {
  CATEGORIES,
  CITIZEN_SERVICES,
  DEFAULT_FEEDBACK,
  DEFAULT_RATES,
  OFFICIAL_PORTALS,
  TOOLS,
  type CustomerFeedbackItem,
  type Lang,
  type RateItem,
  type ToolCategory,
  type ToolId,
} from './data/catalog';
import type { PvcCardPreset, TransferredCardImages } from './components/tools/PhotoPrintTools';
import PRINT_IMG from './assets/images/showcase_print_studio_1794723236529.jpg';
import SERVICE_IMG from './assets/images/showcase_kendra_service_1794723236475.jpg';

const ToolWorkspace = lazy(() =>
  import('./components/ToolWorkspace').then((m) => ({ default: m.ToolWorkspace }))
);

const DocumentAutoCropPage = lazy(() =>
  import('./pages/DocumentAutoCropPage').then((m) => ({ default: m.DocumentAutoCropPage }))
);

const BioDataMakerPage = lazy(() =>
  import('./pages/BioDataMakerPage').then((m) => ({ default: m.BioDataMakerPage }))
);

const JobResumeMakerPage = lazy(() =>
  import('./pages/JobResumeMakerPage').then((m) => ({ default: m.JobResumeMakerPage }))
);

const VisitingCardMakerPage = lazy(() =>
  import('./pages/VisitingCardMakerPage').then((m) => ({ default: m.VisitingCardMakerPage }))
);

const MarathiWeddingMakerPage = lazy(() =>
  import('./weddingInvitation/MarathiWeddingMakerPage').then((m) => ({
    default: m.MarathiWeddingMakerPage,
  }))
);

const PrintHubRouter = lazy(() =>
  import('./printHub/PrintHubRouter').then((m) => ({ default: m.PrintHubRouter }))
);

interface QuickButtonItem {
  id: ToolId;
  preset?: PvcCardPreset;
  labelMr: string;
  labelEn: string;
  subMr: string;
  subEn: string;
  cat: Exclude<ToolCategory, 'all'>;
}

const QUICK_BUTTONS: QuickButtonItem[] = [
  { id: 'document-scanner', labelMr: 'AI डॉक्युमेंट स्कॅनर', labelEn: 'AI Document Scanner', subMr: 'Front & Back ऑटो-क्रॉप', subEn: 'Front & Back Auto-Crop', cat: 'print' },
  { id: 'pvc-card-print', preset: 'aadhaar', labelMr: 'आधार कार्ड प्रिंट (A4)', labelEn: 'Aadhaar Card Print', subMr: '85.6 × 54 mm PVC', subEn: '85.6 × 54 mm PVC', cat: 'print' },
  { id: 'pvc-card-print', preset: 'pan', labelMr: 'पॅन कार्ड प्रिंट (PAN)', labelEn: 'PAN Card Print', subMr: 'पुढील व मागील बाजू', subEn: 'Front & Back A4', cat: 'print' },
  { id: 'pvc-card-print', preset: 'ayushman', labelMr: 'आयुष्मान कार्ड प्रिंट', labelEn: 'Ayushman Card Print', subMr: 'PM-JAY PVC साईझ', subEn: 'PM-JAY PVC Size', cat: 'print' },
  { id: 'pvc-card-print', preset: 'voter', labelMr: 'मतदार ओळखपत्र प्रिंट', labelEn: 'Voter ID Print', subMr: 'e-EPIC A4 लेआउट', subEn: 'e-EPIC A4 Layout', cat: 'print' },
  { id: 'pvc-card-print', preset: 'eshram', labelMr: 'ई-श्रम / लायसन्स प्रिंट', labelEn: 'e-Shram / DL Print', subMr: 'कट लाईन्ससह प्रिंट', subEn: 'With Cut Guides', cat: 'print' },
  { id: 'biodata-maker', labelMr: 'मराठी विवाह बायोडाटा मेकर', labelEn: 'Marriage Biodata Maker', subMr: '२४ टेम्पलेट्स · ₹2 डाउनलोड', subEn: '24 Templates · ₹2 Download', cat: 'print' },
  { id: 'wedding-invitation', labelMr: 'मराठी लग्नपत्रिका मेकर', labelEn: 'Marathi Wedding Card', subMr: '२२ HD टेम्पलेट्स · ₹2 डाउनलोड', subEn: '22 HD Templates · ₹2 Download', cat: 'print' },
  { id: 'passport-studio', labelMr: 'पासपोर्ट फोटो शीट', labelEn: 'Passport Photo Sheet', subMr: '4×6 व A4 (8–30 फोटो)', subEn: '4×6 & A4 Grid', cat: 'photo' },
  { id: 'photo-resizer', labelMr: 'फोटो व सही KB रिसायझर', labelEn: 'Photo & Sign Resizer', subMr: '20KB / 50KB अचूक', subEn: '20KB / 50KB Target', cat: 'photo' },
  { id: 'name-date-photo', labelMr: 'फोटोवर नाव व तारीख', labelEn: 'Name & Date Photo', subMr: 'भरती फॉर्मसाठी', subEn: 'Exam Photo Format', cat: 'photo' },
  { id: 'photo-sign-joiner', labelMr: 'फोटो + सही एकत्र करा', labelEn: 'Photo + Sign Joiner', subMr: 'एका फाईलमध्ये जोडा', subEn: 'Combine into 1 File', cat: 'photo' },
  { id: 'visiting-card', labelMr: 'व्हिजिटिंग कार्ड मेकर', labelEn: 'Visiting Card Maker', subMr: '१० टेम्पलेट्स · ₹2 डाउनलोड', subEn: '10 Templates · ₹2 Download', cat: 'print' },
  { id: 'pdf-merger', labelMr: 'PDF एकत्र करा (Merge)', labelEn: 'PDF Merger', subMr: 'अनेक PDF जोडा', subEn: 'Join Multiple PDFs', cat: 'pdf' },
  { id: 'pdf-splitter', labelMr: 'PDF पाने वेगळी (Split)', labelEn: 'PDF Splitter', subMr: 'हवी पाने काढा', subEn: 'Extract Page Ranges', cat: 'pdf' },
  { id: 'jpg-to-pdf', labelMr: 'फोटो ते PDF (JPG to PDF)', labelEn: 'JPG to PDF', subMr: 'स्कॅन डॉक्युमेंट PDF', subEn: 'Scan Images to A4', cat: 'pdf' },
  { id: 'pdf-watermark', labelMr: 'PDF वॉटरमार्क लावा', labelEn: 'PDF Watermark', subMr: 'ऑफिस शिक्का मजकूर', subEn: 'Stamp All Pages', cat: 'pdf' },
  { id: 'application-generator', labelMr: 'शासकीय अर्ज जनरेटर', labelEn: 'Govt Application', subMr: 'मराठी तयार नमुने', subEn: 'Ready Letter Formats', cat: 'docs' },
  { id: 'affidavit-format', labelMr: 'स्वयंघोषणापत्र / प्रतिज्ञापत्र', labelEn: 'Self-Declaration', subMr: 'आपले सरकार मानक', subEn: 'Aaple Sarkar A4', cat: 'docs' },
  { id: 'job-resume-maker', labelMr: 'नोकरी रेझ्युमे मेकर (CV)', labelEn: 'Job Resume Maker (CV)', subMr: '५ ATS टेम्पलेट्स · ₹2 डाउनलोड', subEn: '5 ATS Templates · ₹2 Download', cat: 'docs' },
  { id: 'invoice-receipt', labelMr: 'ग्राहक पावती व बिल', labelEn: 'Customer Receipt', subMr: 'प्रिंटेबल सेवा पावती', subEn: 'Printable Shop Bill', cat: 'billing' },
  { id: 'rate-list', labelMr: 'सेवा दरपत्रक (Rate Board)', labelEn: 'Service Rate Board', subMr: 'संपादन व प्रिंट', subEn: 'Edit & Print Board', cat: 'billing' },
  { id: 'age-calculator', labelMr: 'परीक्षा वय कॅल्क्युलेटर', labelEn: 'Exam Age Calculator', subMr: 'वर्षे, महिने व दिवस', subEn: 'Exact Cut-off Age', cat: 'calc' },
  { id: 'emi-calculator', labelMr: 'कर्ज EMI व % कॅल्क्युलेटर', labelEn: 'EMI & Marks %', subMr: 'हप्ता व गुण टक्केवारी', subEn: 'Loan & Academic %', cat: 'calc' },
  { id: 'qr-whatsapp', labelMr: 'UPI QR व थेट WhatsApp', labelEn: 'UPI QR & WhatsApp', subMr: 'पेमेंट QR व मेसेज', subEn: 'Pay QR & Quick Chat', cat: 'calc' },
];

const CSC_KING_LOGO = '/assets/aistudio/csc_king_logo_512.webp';

const RATES_STORAGE_KEY = 'randivewadi_seva_rates_v1';
const FEEDBACK_STORAGE_KEY = 'randivewadi_seva_feedback_v1';

function loadSavedRates(): RateItem[] {
  try {
    const raw = localStorage.getItem(RATES_STORAGE_KEY);
    if (!raw) return DEFAULT_RATES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_RATES;
  } catch {
    return DEFAULT_RATES;
  }
}

function loadSavedFeedback(): CustomerFeedbackItem[] {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return DEFAULT_FEEDBACK;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_FEEDBACK;
  } catch {
    return DEFAULT_FEEDBACK;
  }
}

function getCategoryIcon(cat: Exclude<ToolCategory, 'all'>, active = false) {
  const cls = active ? 'w-4 h-4 text-[#EEF4FF]' : undefined;
  switch (cat) {
    case 'photo':
      return <ImageIcon className={cls || 'w-4 h-4 text-[#0A3282]'} />;
    case 'print':
      return <CreditCard className={cls || 'w-4 h-4 text-[#0D47A1]'} />;
    case 'pdf':
      return <Layers className={cls || 'w-4 h-4 text-[#163C7A]'} />;
    case 'docs':
      return <FileText className={cls || 'w-4 h-4 text-[#0E2552]'} />;
    case 'billing':
      return <Receipt className={cls || 'w-4 h-4 text-[#244577]'} />;
    case 'calc':
      return <Calculator className={cls || 'w-4 h-4 text-[#334563]'} />;
  }
}

interface DashboardProps {
  lang: Lang;
  setLang: React.Dispatch<React.SetStateAction<Lang>>;
  activeTool: ToolId | null;
  setActiveTool: React.Dispatch<React.SetStateAction<ToolId | null>>;
  cardPreset: PvcCardPreset;
  setCardPreset: React.Dispatch<React.SetStateAction<PvcCardPreset>>;
  scannedCardTransfer: TransferredCardImages | null;
}

function Dashboard({
  lang,
  setLang,
  activeTool,
  setActiveTool,
  cardPreset,
  setCardPreset,
  scannedCardTransfer,
}: DashboardProps) {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState<ToolCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [rates, setRates] = useState<RateItem[]>(loadSavedRates);
  const [feedbackList, setFeedbackList] = useState<CustomerFeedbackItem[]>(loadSavedFeedback);
  const [showFeedbackForm, setShowFeedbackForm] = useState(false);
  const [fbName, setFbName] = useState('');
  const [fbRole, setFbRole] = useState('');
  const [fbRating, setFbRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [fbReview, setFbReview] = useState('');
  const [fbError, setFbError] = useState('');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // Contact / Inquiry form state
  const [inqName, setInqName] = useState('');
  const [inqPhone, setInqPhone] = useState('');
  const [inqService, setInqService] = useState(CITIZEN_SERVICES[0].nameMr);
  const [inqNote, setInqNote] = useState('');
  const [inqStatus, setInqStatus] = useState<'idle' | 'error' | 'submitted'>('idle');
  const [inqErrorMsg, setInqErrorMsg] = useState('');

  const workspaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (
      activeTool &&
      activeTool !== 'document-scanner' &&
      activeTool !== 'biodata-maker' &&
      activeTool !== 'wedding-invitation' &&
      activeTool !== 'job-resume-maker' &&
      activeTool !== 'visiting-card'
    ) {
      const t = setTimeout(() => {
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => clearTimeout(t);
    }
  }, [activeTool, scannedCardTransfer]);

  const handleSaveRates = (nextRates: RateItem[]) => {
    setRates(nextRates);
    try {
      localStorage.setItem(RATES_STORAGE_KEY, JSON.stringify(nextRates));
    } catch {
      // Ignore storage quota errors
    }
  };

  const openTool = (id: ToolId, preset?: PvcCardPreset) => {
    // Dedicated full-page tools open their own route/page
    if (id === 'document-scanner') {
      navigate('/document-auto-crop');
      return;
    }
    if (id === 'biodata-maker') {
      navigate('/biodata-maker');
      return;
    }
    if (id === 'wedding-invitation') {
      navigate('/marathi-lagnapatrika-maker');
      return;
    }
    if (id === 'job-resume-maker') {
      navigate('/job-resume-maker');
      return;
    }
    if (id === 'visiting-card') {
      navigate('/visiting-card-maker');
      return;
    }
    if (preset) setCardPreset(preset);
    else if (id === 'pvc-card-print') setCardPreset('general');
    setActiveTool(id);
    setTimeout(() => {
      workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS.filter((t) => {
      const catOk = activeCat === 'all' || t.cat === activeCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        t.nameMr.toLowerCase().includes(q) ||
        t.nameEn.toLowerCase().includes(q) ||
        t.descMr.toLowerCase().includes(q) ||
        t.descEn.toLowerCase().includes(q)
      );
    });
  }, [activeCat, searchQuery]);

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = inqPhone.replace(/\D/g, '');
    if (inqName.trim().length < 2) {
      setInqStatus('error');
      setInqErrorMsg(lang === 'mr' ? 'कृपया तुमचे पूर्ण नाव लिहा.' : 'Please enter your full name.');
      return;
    }
    if (digits.length !== 10) {
      setInqStatus('error');
      setInqErrorMsg(lang === 'mr' ? 'कृपया अचूक १० अंकी मोबाईल नंबर लिहा.' : 'Please enter a valid 10-digit mobile number.');
      return;
    }
    setInqErrorMsg('');
    setInqStatus('submitted');
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (fbName.trim().length < 2) {
      setFbError(lang === 'mr' ? 'कृपया तुमचे नाव लिहा.' : 'Please enter your name.');
      return;
    }
    if (fbReview.trim().length < 8) {
      setFbError(lang === 'mr' ? 'कृपया तुमचा अनुभव थोडक्यात लिहा.' : 'Please write a short review.');
      return;
    }
    const newItem: CustomerFeedbackItem = {
      id: `fb-${Date.now()}`,
      nameMr: fbName.trim(),
      nameEn: fbName.trim(),
      roleMr: fbRole.trim() || 'नागरिक · रणदिवेवाडी',
      roleEn: fbRole.trim() || 'Citizen · Randivewadi',
      rating: fbRating,
      reviewMr: fbReview.trim(),
      reviewEn: fbReview.trim(),
    };
    const next = [newItem, ...feedbackList];
    setFeedbackList(next);
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setFbName('');
    setFbRole('');
    setFbRating(5);
    setFbReview('');
    setFbError('');
    setShowFeedbackForm(false);
  };

  return (
    <div className="aurora-canvas text-[#0A1931]">
      {/* Ambient Aurora Morphism Light Mesh (GPU-Light Pure Radial Gradients — zero heavy blur repaints) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden no-print">
        <div
          className="aurora-orb-a absolute -top-36 -left-24 w-[48rem] h-[48rem] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(13,71,161,0.16) 0%, rgba(56,132,255,0.14) 42%, transparent 70%)' }}
        />
        <div
          className="aurora-orb-b absolute top-16 -right-32 w-[44rem] h-[44rem] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(224,163,20,0.16) 0%, rgba(13,71,161,0.12) 44%, transparent 70%)' }}
        />
        <div
          className="aurora-orb-c absolute -bottom-44 left-1/3 w-[50rem] h-[46rem] rounded-full"
          style={{ background: 'radial-gradient(circle, rgba(158,192,250,0.36) 0%, rgba(224,163,20,0.10) 46%, transparent 72%)' }}
        />
      </div>

      {/* Top Bar: Strict 3-Zone Contract with Aurora Frosted Glass */}
      <header className="sticky top-0 z-40 aurora-header no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-extrabold tracking-tight text-[#061A40] whitespace-nowrap shrink-0"
          >
            <img
              src={CSC_KING_LOGO}
              alt="CSC King Logo"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-[#D4AF37]/80 shadow-sm bg-[#001B63] shrink-0"
            />
            <span>
              CSC <span className="text-[#B87B00]">King</span>
            </span>
          </a>

          <nav aria-label="Primary" className="hidden md:flex items-center gap-5 text-sm font-medium text-[#334563]">
            <Link
              to="/print-hub"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#061A40] border border-[#D4AF37]/55 text-white font-display text-xs font-bold tracking-wide hover:bg-[#0D47A1] transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5 text-[#F5C542]" />
              <span>PRINT HUB</span>
            </Link>
            <a href="#tools" className="hover:text-[#0A3282] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors">
              {lang === 'mr' ? 'डिजीटल टूल्स' : 'CSC Tools'}
            </a>
            <a href="#print-hub" className="hover:text-[#0A3282] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors">
              {lang === 'mr' ? 'स्मार्ट प्रिंट झोन' : 'Smart Print Zone'}
            </a>
            <a href="#services" className="hover:text-[#0A3282] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors">
              {lang === 'mr' ? 'नागरिक सेवा' : 'Services'}
            </a>
            <a href="#portals" className="hover:text-[#0A3282] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors">
              {lang === 'mr' ? 'शासकीय पोर्टल' : 'Portals'}
            </a>
            <a href="#contact" className="hover:text-[#0A3282] hover:underline underline-offset-4 whitespace-nowrap shrink-0 transition-colors">
              {lang === 'mr' ? 'संपर्क' : 'Contact'}
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/print-hub"
              className="md:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1F3A] text-white font-display text-xs font-bold tracking-wide hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <Printer className="w-3.5 h-3.5 text-[#FB923C]" />
              <span>PRINT HUB</span>
            </Link>
            <button
              type="button"
              onClick={() => openTool('rate-list')}
              className="glass-spotlight glass-spotlight-primary px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{lang === 'mr' ? 'दरपत्रक पहा' : 'Rate Board'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 md:py-12 space-y-16">
        {/* Hero Split + Workspace Language Toggle */}
        <section className="space-y-8 no-print">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#CBD8EE]/80 pb-4">
            <p className="text-xs sm:text-sm text-[#244577] font-medium">
              {lang === 'mr'
                ? 'ग्रामपंचायत रणदिवेवाडी · CSC व आपले सरकार अधिकृत नागरी सुविधा केंद्र'
                : 'Gram Panchayat Randivewadi · Authorized CSC & Aaple Sarkar Citizen Center'}
            </p>

            <div className="inline-flex items-center p-1 aurora-segmented rounded-xl" role="group" aria-label="Language switch">
              <button
                type="button"
                onClick={() => setLang('mr')}
                className={`glass-spotlight px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'mr' ? 'bg-[#0A3282] text-[#EEF4FF] shadow-sm' : 'text-[#334563] hover:text-[#061A40]'
                }`}
              >
                <span>मराठी</span>
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`glass-spotlight px-3 py-1 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  lang === 'en' ? 'bg-[#0A3282] text-[#EEF4FF] shadow-sm' : 'text-[#334563] hover:text-[#061A40]'
                }`}
              >
                <span>English</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <h1
                className="font-display font-extrabold tracking-tight text-[#061A40] leading-[1.15]"
                style={{ fontSize: 'clamp(2rem, 3.6vw, 3.25rem)', textWrap: 'balance' }}
              >
                {lang === 'mr'
                  ? 'CSC King — सर्व शासकीय सेवा, प्रिंट हब आणि डिजीटल टूल्स'
                  : 'CSC King — All CSC Services, Print Hub & Digital Tools'}
              </h1>

              <p className="text-base text-[#334563] leading-relaxed max-w-xl">
                {lang === 'mr'
                  ? 'उत्पन्न, रहिवासी, ७/१२ व पॅन कार्ड सेवांसह AI डॉक्युमेंट स्कॅनर, फोटो-सही KB रिसायझर, PVC कार्ड A4 प्रिंट, PDF मर्ज आणि मराठी अर्ज जनरेटर थेट तुमच्या ब्राउझरमध्ये वापरा.'
                  : 'Access citizen certificate checklists alongside instant AI Document Auto-Crop, Photo KB resizing, 85.6 × 54 mm PVC card printing, PDF merge/split, and Marathi application generators.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#tools"
                  onClick={(e) => {
                    e.preventDefault();
                    openTool('document-scanner');
                  }}
                  className="glass-spotlight glass-spotlight-amber inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  <span>{lang === 'mr' ? 'प्रिंट व डिजीटल टूल्स वापरा' : 'Launch Tool Studio'}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to="/marathi-lagnapatrika-maker"
                  className="glass-spotlight glass-spotlight-primary inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap cursor-pointer shadow-md"
                >
                  <Sparkles className="w-4 h-4 text-[#F5C542]" />
                  <span>{lang === 'mr' ? 'मराठी लग्नपत्रिका मेकर' : 'Marathi Wedding Card Maker'}</span>
                </Link>
                <a
                  href="#services"
                  className="glass-spotlight glass-spotlight-surface inline-flex items-center gap-2 px-5 py-3 rounded-xl text-[#061A40] text-sm font-semibold whitespace-nowrap cursor-pointer"
                >
                  <span>{lang === 'mr' ? 'कागदपत्रे व सेवा पहा' : 'View Citizen Services'}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-center justify-center">
              <div
                className="w-full max-w-[440px] aspect-square rounded-3xl overflow-hidden border-2 border-[#D4AF37]/75 bg-[#00185C] shadow-2xl ring-4 ring-[#001B63]/10"
              >
                <img
                  src={CSC_KING_LOGO}
                  alt={
                    lang === 'mr'
                      ? 'CSC King — सर्व CSC सेवा एकाच ठिकाणी'
                      : 'CSC King — All CSC Services at One Place'
                  }
                  fetchPriority="high"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Metric Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            <div className="aurora-glass rounded-2xl p-5">
              <p className="font-mono text-2xl font-bold text-[#061A40]">{TOOLS.length}+</p>
              <p className="text-xs font-medium text-[#334563] mt-1">
                {lang === 'mr' ? 'मोफत ब्राउझर टूल्स (फोटो, PDF, प्रिंट)' : 'Free Browser Tools (Photo, PDF, Print)'}
              </p>
            </div>
            <div className="aurora-glass rounded-2xl p-5">
              <p className="font-mono text-2xl font-bold text-[#0A3282]">100%</p>
              <p className="text-xs font-medium text-[#334563] mt-1">
                {lang === 'mr' ? 'गोपनीयता — कागदपत्रे तुमच्याच डिव्हाइसवर' : 'Client-Side Privacy — Zero Server Upload'}
              </p>
            </div>
            <div className="aurora-glass rounded-2xl p-5">
              <p className="font-mono text-2xl font-bold text-[#163C7A]">85.6 × 54 mm</p>
              <p className="text-xs font-medium text-[#334563] mt-1">
                {lang === 'mr' ? 'अचूक PVC व A4 पासपोर्ट प्रिंट मापे' : 'Exact ISO PVC & A4 Passport Sizing'}
              </p>
            </div>
            <div className="aurora-glass rounded-2xl p-5">
              <p className="font-mono text-2xl font-bold text-[#0D47A1]">9 AM – 8 PM</p>
              <p className="text-xs font-medium text-[#334563] mt-1">
                {lang === 'mr' ? 'रणदिवेवाडी केंद्र कार्यरत वेळ' : 'Randivewadi Kendra Service Hours'}
              </p>
            </div>
          </div>
        </section>

        {/* Quick Action Buttons Strip: 1-Click Launch with Glass Spotlight Animation */}
        <section aria-label={lang === 'mr' ? 'झटपट टूल बटणे' : 'Quick Launch Tools'} className="space-y-4 no-print">
          {/* Prominent Dedicated DOCUMENT AUTO CROP Launch Card (Navigates to /document-auto-crop) */}
          <div className="aurora-glass-strong rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border border-[#E0A314]/65 shadow-lg">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#0A3282] via-[#0D47A1] to-[#061A40] text-[#EEF4FF] flex items-center justify-center shrink-0 shadow-md ring-1 ring-[#9EC0FA]/50">
                <ScanLine className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0A3282]">
                  {lang === 'mr' ? 'स्वतंत्र डॉक्युमेंट स्कॅनर व ऑटो-क्रॉप पेज' : 'Dedicated Document Scanner Workspace'}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#061A40]">
                  DOCUMENT AUTO CROP
                </h2>
                <p className="text-xs sm:text-sm text-[#334563] max-w-2xl leading-relaxed">
                  {lang === 'mr'
                    ? 'ऑटो-एज डिटेक्शन, ४-कोपरे अ‍ॅडजस्टमेंट, तिरकेपणा सुधारणा, फिरवणे, स्पष्टता वाढवणे आणि JPG/PNG/A4 PDF डाउनलोडसाठी स्वतंत्र पेजवर उघडा.'
                    : 'Open the dedicated Document Auto Crop webpage for automatic edge detection, 4-corner adjustment, perspective correction, rotation, enhancement, and download.'}
                </p>
              </div>
            </div>

            <Link
              to="/document-auto-crop"
              className="glass-spotlight glass-spotlight-primary inline-flex items-center justify-center gap-3 px-7 py-4 rounded-2xl text-sm sm:text-base font-extrabold tracking-wide whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
            >
              <Crop className="w-5 h-5 text-[#9EC0FA]" />
              <span>DOCUMENT AUTO CROP</span>
              <ArrowRight className="w-5 h-5 text-[#EEF4FF]" />
            </Link>
          </div>

          <div className="flex items-baseline justify-between gap-4 pt-1">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#061A40]">
              {lang === 'mr' ? 'झटपट सेवा बटणे — एका क्लिकवर टूल उघडा' : 'Quick Launch Buttons — Open Any Tool in One Click'}
            </h2>
            <span className="text-xs font-mono text-[#5B6E8C] hidden sm:inline">
              {QUICK_BUTTONS.length} {lang === 'mr' ? 'थेट बटणे' : 'Direct Buttons'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {QUICK_BUTTONS.map((btn, idx) => {
              const isBtnActive =
                activeTool === btn.id && (btn.id !== 'pvc-card-print' || cardPreset === (btn.preset || 'general'));
              return (
                <button
                  key={`${btn.id}-${btn.preset || idx}`}
                  type="button"
                  onClick={() => openTool(btn.id, btn.preset)}
                  className={`glass-spotlight text-left p-3.5 rounded-2xl flex flex-col justify-between gap-2 min-h-[84px] cursor-pointer ${
                    isBtnActive
                      ? 'glass-spotlight-primary text-white'
                      : 'glass-spotlight-surface text-[#0A1931]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span>{getCategoryIcon(btn.cat, isBtnActive)}</span>
                    <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${isBtnActive ? 'text-[#EEF4FF]' : 'text-[#E0A314]'}`} />
                  </div>
                  <div className="w-full">
                    <span className={`block text-xs font-bold leading-snug ${isBtnActive ? 'text-white' : 'text-[#0A1931]'}`}>
                      {lang === 'mr' ? btn.labelMr : btn.labelEn}
                    </span>
                    <span className={`block text-[11px] mt-0.5 truncate ${isBtnActive ? 'text-[#DCE8FF]' : 'text-[#5B6E8C]'}`}>
                      {lang === 'mr' ? btn.subMr : btn.subEn}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Interactive Tool Workspace (excludes dedicated full-page routes) */}
        <div ref={workspaceRef}>
          {activeTool &&
            activeTool !== 'document-scanner' &&
            activeTool !== 'biodata-maker' &&
            activeTool !== 'wedding-invitation' &&
            activeTool !== 'job-resume-maker' &&
            activeTool !== 'visiting-card' && (
            <Suspense
              fallback={
                <div className="aurora-glass-strong rounded-3xl p-10 text-center text-sm font-medium text-[#334563]">
                  {lang === 'mr' ? 'टूल लोड होत आहे...' : 'Loading tool...'}
                </div>
              }
            >
              <ToolWorkspace
                activeTool={activeTool}
                cardPreset={cardPreset}
                scannedCardTransfer={scannedCardTransfer}
                lang={lang}
                rates={rates}
                onSaveRates={handleSaveRates}
                onSelectTool={(id) => openTool(id)}
                onClose={() => setActiveTool(null)}
              />
            </Suspense>
          )}
        </div>

        {/* Section 01: CSC Digital Tool Hub */}
        <section id="tools" className="space-y-6 no-print">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#5B6E8C]">
                {lang === 'mr' ? '01. सर्व डिजीटल साधने' : '01. Browser Utility Suite'}
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-[#061A40]">
                {lang === 'mr' ? 'CSC ऑपरेटर व नागरिक टूल्स हब' : 'CSC & Citizen Tool Hub'}
              </h2>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#5B6E8C] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'mr' ? 'टूल शोधा (उदा. PVC, फोटो, PDF, अर्ज)...' : 'Search tools (PVC, PDF, Resume, EMI)...'}
                className="w-full pl-10 pr-4 py-2.5 text-sm aurora-glass rounded-xl text-[#0A1931] placeholder:text-[#5B6E8C] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/35 focus:border-[#E0A314]"
              />
            </div>
          </div>

          {/* Interactive Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 aurora-segmented rounded-2xl w-fit">
            {CATEGORIES.map((cat) => {
              const count = cat.id === 'all' ? TOOLS.length : TOOLS.filter((t) => t.cat === cat.id).length;
              const isActive = activeCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCat(cat.id)}
                  className={`glass-spotlight px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'glass-spotlight-primary text-white'
                      : 'text-[#334563] hover:text-[#061A40] hover:bg-[#EEF4FF]/80'
                  }`}
                >
                  <span>
                    {lang === 'mr' ? cat.nameMr : cat.nameEn}{' '}
                    <span className="font-mono opacity-80">({count})</span>
                  </span>
                </button>
              );
            })}
          </div>

          {/* Tool Cards Grid (Aurora Glass + Spotlight) */}
          {filteredTools.length === 0 ? (
            <div className="aurora-glass rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm text-[#334563]">
                {lang === 'mr' ? 'शोधलेल्या नावाचे टूल आढळले नाही.' : 'No tools match your search query.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCat('all');
                }}
                className="glass-spotlight glass-spotlight-primary px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer"
              >
                <span>{lang === 'mr' ? 'सर्व टूल्स दाखवा' : 'Reset Filters'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredTools.map((tool) => {
                const isSelected = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => openTool(tool.id)}
                    className={`glass-spotlight glass-spotlight-surface text-left w-full rounded-2xl p-5 flex flex-col justify-between cursor-pointer ${
                      isSelected ? 'ring-2 ring-[#0A3282]/65 bg-[#F7FAFF]/95' : ''
                    }`}
                  >
                    <div className="space-y-2.5 w-full">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#5B6E8C]">
                        <span className="truncate">{lang === 'mr' ? tool.metaMr : tool.metaEn}</span>
                        {getCategoryIcon(tool.cat)}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#0A1931] leading-snug">
                        {lang === 'mr' ? tool.nameMr : tool.nameEn}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#334563] leading-relaxed">
                        {lang === 'mr' ? tool.descMr : tool.descEn}
                      </p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-[#CBD8EE]/75 w-full flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A3282]">
                        {lang === 'mr' ? 'टूल उघडा' : 'Open Tool'}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-[11px] font-mono text-[#5B6E8C]">
                        {lang === 'mr' ? 'मोफत' : 'FREE'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 02: AK Print Hub & Pro CSC Print Studio Showcase */}
        <section id="print-hub" className="aurora-glass-strong rounded-3xl p-6 md:p-8 no-print">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-5">
              {!imgErrors.print ? (
                <img
                  src={PRINT_IMG}
                  alt={lang === 'mr' ? 'PVC कार्ड व पासपोर्ट फोटो प्रिंट हब' : 'PVC Card and Passport Photo Print Studio'}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, print: true }))}
                  className="w-full h-64 lg:h-full object-cover rounded-2xl border border-[#DCE8FF] shadow-md"
                />
              ) : (
                <div className="w-full h-64 lg:h-full rounded-2xl border border-[#DCE8FF] bg-[#EEF4FF]/60 flex items-center justify-center p-6">
                  <Printer className="w-10 h-10 text-[#5B6E8C]" />
                </div>
              )}
            </div>

            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#5B6E8C]">
                  {lang === 'mr' ? '02. स्मार्ट प्रिंट झोन' : '02. Smart Print Zone'}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#061A40]">
                  {lang === 'mr'
                    ? 'अचूक PVC कार्ड, पासपोर्ट फोटो आणि व्हिजिटिंग कार्ड प्रिंट'
                    : 'Precision PVC Cards, Passport Sheets & Visiting Card Printing'}
                </h2>
                <p className="text-sm text-[#334563] leading-relaxed">
                  {lang === 'mr'
                    ? 'फोटोशॉपशिवाय थेट ब्राउझरमध्ये आधार, पॅन, मतदान आणि आयुष्मान कार्डची पुढील-मागील बाजू A4 वर कट लाईन्ससह प्रिंटसाठी तयार करा.'
                    : 'Prepare front-and-back Aadhaar, PAN, Ayushman, passport grids and visiting cards at exact millimeter print dimensions without desktop software.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'pvc-card-print' as ToolId,
                    titleMr: 'PVC / PAN / आधार कार्ड प्रिंट',
                    titleEn: 'PAN & Aadhaar A4 Print',
                    spec: '85.6 × 54 mm · A4',
                  },
                  {
                    id: 'passport-studio' as ToolId,
                    titleMr: 'पासपोर्ट फोटो शीट मेकर',
                    titleEn: 'Passport Photo Sheet',
                    spec: '4×6 / A4 · 8 to 30 Photos',
                  },
                  {
                    id: 'biodata-maker' as ToolId,
                    titleMr: 'मराठी विवाह बायोडाटा मेकर (२४ मोफत टेम्पलेट्स)',
                    titleEn: 'Marathi Marriage Biodata Maker (24 Free)',
                    spec: '8 HD + 16 Classic · Draft Save · PDF',
                  },
                  {
                    id: 'wedding-invitation' as ToolId,
                    titleMr: 'मराठी लग्नपत्रिका मेकर (२२ HD टेम्पलेट्स)',
                    titleEn: 'Marathi Wedding Invitation Card Maker (22 HD)',
                    spec: '22 Original HD · Free PNG / JPG / PDF',
                  },
                  {
                    id: 'job-resume-maker' as ToolId,
                    titleMr: 'नोकरी रेझ्युमे मेकर (Job CV · ५ ATS टेम्पलेट्स)',
                    titleEn: 'Job Resume Maker (5 ATS Templates)',
                    spec: '5 Free ATS Layouts · HD A4 PDF / JPG',
                  },
                  {
                    id: 'visiting-card' as ToolId,
                    titleMr: 'व्हिजिटिंग कार्ड मेकर (10 टेम्पलेट्स)',
                    titleEn: 'Visiting Card Maker (10 Templates)',
                    spec: '10 Templates · HD PNG & A4 PDF',
                  },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openTool(item.id)}
                    className="glass-spotlight glass-spotlight-surface text-left p-4 rounded-2xl cursor-pointer"
                  >
                    <span className="block font-mono text-[11px] text-[#163C7A]">{item.spec}</span>
                    <span className="block text-sm font-bold text-[#0A1931] mt-1">
                      {lang === 'mr' ? item.titleMr : item.titleEn}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DCE8FF]/80">
                <p className="text-xs text-[#244577] font-medium">
                  {lang === 'mr'
                    ? 'ऑनलाईन PDF / फोटो अपलोड करून प्रिंट ऑर्डर द्या व काऊंटरवरून तयार प्रिंट घ्या.'
                    : 'Upload PDFs or images online and collect ready prints at the Randivewadi counter.'}
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Link
                    to="/print-hub"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#FB923C]" />
                    <span>{lang === 'mr' ? 'PRINT HUB ऑनलाईन ऑर्डर' : 'Open PRINT HUB'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/print-hub/track-order"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#0B1F3A]/25 bg-white/80 text-[#0B1F3A] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap"
                  >
                    <span>{lang === 'mr' ? 'ऑर्डर ट्रॅक करा' : 'Track Order'}</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 03: Randivewadi Aaple Sarkar Citizen Services & Required Documents */}
        <section id="services" className="space-y-6 no-print">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 space-y-2 flex flex-col justify-center">
              <p className="text-xs font-medium text-[#5B6E8C]">
                {lang === 'mr' ? '03. रणदिवेवाडी नागरिक सेवा' : '03. Randivewadi Citizen Services'}
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-[#061A40]">
                {lang === 'mr'
                  ? 'प्रत्येक दाखल्यासाठी लागणारी कागदपत्रे व कालावधी'
                  : 'Required Document Checklists & Processing Timelines'}
              </h2>
              <p className="text-sm text-[#334563] leading-relaxed max-w-2xl">
                {lang === 'mr'
                  ? 'केंद्रात येण्यापूर्वी खालील यादीतून आवश्यक कागदपत्रे तपासून घ्या. सोबतच स्वयंघोषणापत्र आणि अर्ज येथूनच प्रिंट करू शकता.'
                  : 'Verify required documents before visiting the Randivewadi Seva Kendra counter, and print ready self-declarations directly.'}
              </p>
            </div>
            <div className="lg:col-span-5">
              {!imgErrors.service ? (
                <img
                  src={SERVICE_IMG}
                  alt={lang === 'mr' ? 'नागरिकांना ऑनलाईन सेवा मदत' : 'Seva Kendra operator assisting citizen'}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, service: true }))}
                  className="w-full h-56 lg:h-full object-cover rounded-2xl border border-[#DCE8FF] shadow-sm"
                />
              ) : (
                <div className="w-full h-56 rounded-2xl border border-[#DCE8FF] bg-[#EEF4FF]/60 flex items-center justify-center">
                  <FileText className="w-8 h-8 text-[#5B6E8C]" />
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CITIZEN_SERVICES.map((svc) => (
              <article key={svc.id} className="aurora-glass rounded-2xl p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#5B6E8C]">
                      {lang === 'mr' ? svc.categoryMr : svc.categoryEn} · {lang === 'mr' ? svc.feeNoteMr : svc.feeNoteEn}
                    </p>
                    <h3 className="font-display text-base font-bold text-[#0A1931] mt-1">
                      {lang === 'mr' ? svc.nameMr : svc.nameEn}
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#0A3282] font-semibold whitespace-nowrap shrink-0">
                    {lang === 'mr' ? svc.timelineMr : svc.timelineEn}
                  </span>
                </div>

                <ul className="space-y-1.5 text-xs sm:text-sm text-[#334563] border-t border-[#CBD8EE]/75 pt-3">
                  {(lang === 'mr' ? svc.docsMr : svc.docsEn).map((doc) => (
                    <li key={doc} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0A3282] shrink-0 mt-0.5" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 flex flex-wrap gap-2.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => openTool('affidavit-format')}
                    className="glass-spotlight glass-spotlight-surface px-3 py-1.5 rounded-lg text-[#0A3282] cursor-pointer whitespace-nowrap"
                  >
                    <span>{lang === 'mr' ? 'स्वयंघोषणापत्र बनवा →' : 'Make Self-Declaration →'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openTool('application-generator')}
                    className="glass-spotlight glass-spotlight-surface px-3 py-1.5 rounded-lg text-[#0E2552] cursor-pointer whitespace-nowrap"
                  >
                    <span>{lang === 'mr' ? 'अर्ज नमुना पहा →' : 'Application Format →'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 04: Customer Feedback */}
        <section id="feedback" className="space-y-6 no-print">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#5B6E8C]">
                {lang === 'mr' ? '04. नागरिकांचे अनुभव' : '04. Citizen Reviews'}
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-[#061A40]">
                {lang === 'mr' ? 'ग्राहक अभिप्राय (Customer Feedback)' : 'Customer Feedback'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setShowFeedbackForm((prev) => !prev)}
              className="glass-spotlight glass-spotlight-surface self-start sm:self-auto px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#061A40] whitespace-nowrap cursor-pointer"
            >
              <span>
                {showFeedbackForm
                  ? lang === 'mr'
                    ? 'फॉर्म बंद करा'
                    : 'Close Form'
                  : lang === 'mr'
                    ? 'तुमचा अभिप्राय नोंदवा'
                    : 'Write a Review'}
              </span>
            </button>
          </div>

          {showFeedbackForm && (
            <form
              onSubmit={handleFeedbackSubmit}
              className="aurora-glass-strong rounded-2xl p-5 md:p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334563] mb-1">
                    {lang === 'mr' ? 'ग्राहकाचे नाव' : 'Client Name'}
                  </label>
                  <input
                    type="text"
                    value={fbName}
                    onChange={(e) => setFbName(e.target.value)}
                    placeholder={lang === 'mr' ? 'उदा. विजय कुलकर्णी' : 'e.g. Vijay Kulkarni'}
                    className="w-full px-3 py-2 text-sm border border-[#CBD8EE] rounded-xl bg-white/95 text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334563] mb-1">
                    {lang === 'mr' ? 'गाव / सेवा (ऐच्छिक)' : 'Village / Role (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={fbRole}
                    onChange={(e) => setFbRole(e.target.value)}
                    placeholder={lang === 'mr' ? 'उदा. शेतकरी · रणदिवेवाडी' : 'e.g. Farmer · Randivewadi'}
                    className="w-full px-3 py-2 text-sm border border-[#CBD8EE] rounded-xl bg-white/95 text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                  />
                </div>
                <div>
                  <span className="block text-xs font-medium text-[#334563] mb-1">
                    {lang === 'mr' ? 'रेटिंग (१ ते ५ स्टार)' : 'Rating (1–5 Stars)'}
                  </span>
                  <div className="flex items-center gap-1.5 py-1.5" role="group" aria-label="Star rating">
                    {([1, 2, 3, 4, 5] as const).map((starVal) => (
                      <button
                        key={starVal}
                        type="button"
                        onClick={() => setFbRating(starVal)}
                        aria-label={`${starVal} stars`}
                        className="p-1 rounded hover:bg-[#EEF4FF] transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            starVal <= fbRating ? 'fill-[#E0A314] text-[#0A3282]' : 'text-[#CBD8EE]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-mono text-[#334563]">{fbRating}.0 / 5</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334563] mb-1">
                  {lang === 'mr' ? 'तुमचा अनुभव' : 'Short Review'}
                </label>
                <textarea
                  rows={2}
                  value={fbReview}
                  onChange={(e) => setFbReview(e.target.value)}
                  placeholder={
                    lang === 'mr'
                      ? 'केंद्रातील सेवेबद्दल तुमचा अनुभव थोडक्यात लिहा...'
                      : 'Share your experience with our Seva Kendra services...'
                  }
                  className="w-full px-3 py-2 text-sm border border-[#CBD8EE] rounded-xl bg-white/95 text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                />
              </div>

              {fbError && <p className="text-xs text-[#0A3282] font-semibold">{fbError}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="glass-spotlight glass-spotlight-primary px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  <span>{lang === 'mr' ? 'अभिप्राय प्रकाशित करा' : 'Submit Feedback'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {feedbackList.slice(0, 4).map((item) => (
              <article
                key={item.id}
                className="aurora-glass rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-0.5" aria-label={`${item.rating} out of 5 stars`}>
                      {([1, 2, 3, 4, 5] as const).map((starIdx) => (
                        <Star
                          key={starIdx}
                          className={`w-4 h-4 ${
                            starIdx <= item.rating ? 'fill-[#E0A314] text-[#0A3282]' : 'text-[#CBD8EE]'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#163C7A]">
                      {item.rating}.0 / 5
                    </span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#334563] leading-relaxed">
                    “{lang === 'mr' ? item.reviewMr : item.reviewEn}”
                  </p>
                </div>

                <div className="pt-3 border-t border-[#CBD8EE]/75">
                  <h3 className="font-display text-sm font-bold text-[#0A1931]">
                    {lang === 'mr' ? item.nameMr : item.nameEn}
                  </h3>
                  <p className="text-xs text-[#5B6E8C] mt-0.5">
                    {lang === 'mr' ? item.roleMr : item.roleEn}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 05: Official Maharashtra & CSC Portal Quick Links */}
        <section id="portals" className="space-y-6 no-print">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#5B6E8C]">
              {lang === 'mr' ? '05. थेट अधिकृत वेबसाईट' : '05. Official Portal Directory'}
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#061A40]">
              {lang === 'mr' ? 'महाराष्ट्र शासन व CSC पोर्टल क्विक लिंक्स' : 'Official Maharashtra & CSC Portal Quick Links'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {OFFICIAL_PORTALS.map((portal) => (
              <a
                key={portal.id}
                href={portal.url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass-spotlight glass-spotlight-surface group rounded-2xl p-4 flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#5B6E8C]">
                    <span>{lang === 'mr' ? portal.groupMr : portal.groupEn}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#E0A314] group-hover:text-[#0A3282] shrink-0 transition-colors" />
                  </div>
                  <h3 className="font-display text-sm font-bold text-[#0A1931] mt-1.5 group-hover:text-[#0A3282] transition-colors">
                    {lang === 'mr' ? portal.nameMr : portal.nameEn}
                  </h3>
                  <p className="text-xs text-[#334563] mt-1">{lang === 'mr' ? portal.descMr : portal.descEn}</p>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Section 06: Service Inquiry & Randivewadi Kendra Contact */}
        <section id="contact" className="aurora-glass-strong rounded-3xl p-6 md:p-8 no-print">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <p className="text-xs font-medium text-[#5B6E8C]">
                  {lang === 'mr' ? '06. केंद्र संपर्क व वेळ' : '06. Kendra Contact & Hours'}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#061A40]">
                  {lang === 'mr' ? 'CSC King, रणदिवेवाडी' : 'CSC King, Randivewadi'}
                </h2>
                <p className="text-sm text-[#334563] leading-relaxed">
                  {lang === 'mr'
                    ? 'कोणत्याही दाखल्याची माहिती, कागदपत्रे तपासणी किंवा ऑनलाईन फॉर्मसाठी केंद्रात संपर्क साधा किंवा चौकशी नोंदवा.'
                    : 'Visit our counter or submit an inquiry below for certificate guidance, 7/12 prints or exam form assistance.'}
                </p>
              </div>

              <div className="space-y-3 text-sm text-[#334563] pt-2 border-t border-[#CBD8EE]/80">
                <p className="flex items-center gap-2.5 font-semibold text-[#0A1931]">
                  <User className="w-4 h-4 text-[#0A3282] shrink-0" />
                  <span>
                    {lang === 'mr' ? 'संचालक: अक्षय अशोक सावंत' : 'Operator: Akshay Ashok Sawant'}
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#0D47A1] shrink-0 mt-0.5" />
                  <span>
                    {lang === 'mr'
                      ? 'मु. पो. रणदिवेवाडी, महाराष्ट्र'
                      : 'At Post Randivewadi, Maharashtra'}
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#163C7A] shrink-0" />
                  <span>
                    {lang === 'mr'
                      ? 'सोमवार ते शनिवार · सकाळी ९:०० ते रात्री ८:००'
                      : 'Monday – Saturday · 9:00 AM to 8:00 PM'}
                  </span>
                </p>
                <p className="flex items-center gap-2.5 font-mono text-[#0A1931]">
                  <Phone className="w-4 h-4 text-[#0E2552] shrink-0" />
                  <span>+91 85308 38781</span>
                </p>
              </div>
            </div>

            <form onSubmit={handleInquirySubmit} className="lg:col-span-7 space-y-4 bg-[#FFF8FC]/75 border border-[#DCE8FF] rounded-2xl p-6">
              <h3 className="font-display text-base font-bold text-[#061A40]">
                {lang === 'mr' ? 'नागरिक सेवा चौकशी / अपॉइंटमेंट' : 'Citizen Service Inquiry'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#334563] mb-1">
                    {lang === 'mr' ? 'पूर्ण नाव' : 'Full Name'}
                  </label>
                  <input
                    type="text"
                    value={inqName}
                    onChange={(e) => setInqName(e.target.value)}
                    placeholder={lang === 'mr' ? 'उदा. सुरेश पाटील' : 'e.g. Suresh Patil'}
                    className="w-full px-3 py-2 text-sm bg-white/95 border border-[#CBD8EE] rounded-xl text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#334563] mb-1">
                    {lang === 'mr' ? 'मोबाईल क्रमांक (१० अंकी)' : '10-Digit Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    value={inqPhone}
                    onChange={(e) => setInqPhone(e.target.value)}
                    placeholder="8530838781"
                    className="w-full px-3 py-2 text-sm font-mono bg-white/95 border border-[#CBD8EE] rounded-xl text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334563] mb-1">
                  {lang === 'mr' ? 'हवी असलेली सेवा' : 'Required Service'}
                </label>
                <select
                  value={inqService}
                  onChange={(e) => setInqService(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/95 border border-[#CBD8EE] rounded-xl text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                >
                  {CITIZEN_SERVICES.map((s) => (
                    <option key={s.id} value={lang === 'mr' ? s.nameMr : s.nameEn}>
                      {lang === 'mr' ? s.nameMr : s.nameEn}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334563] mb-1">
                  {lang === 'mr' ? 'संदेश / शंका (ऐच्छिक)' : 'Notes (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={inqNote}
                  onChange={(e) => setInqNote(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white/95 border border-[#CBD8EE] rounded-xl text-[#0A1931] focus:outline-none focus:ring-2 focus:ring-[#0A3282]/30 focus:border-[#E0A314]"
                />
              </div>

              {inqStatus === 'error' && <p className="text-xs text-[#0A3282] font-semibold">{inqErrorMsg}</p>}
              {inqStatus === 'submitted' && (
                <div className="p-3 rounded-xl bg-[#EEF4FF] border border-[#E0A314] text-xs text-[#061A40] font-medium">
                  {lang === 'mr'
                    ? `धन्यवाद ${inqName}! तुमची "${inqService}" विषयी चौकशी नोंदवली गेली आहे. लवकरच संपर्क साधला जाईल.`
                    : `Thank you ${inqName}! Your inquiry for "${inqService}" has been recorded.`}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  className="glass-spotlight glass-spotlight-primary px-5 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
                >
                  <span>{lang === 'mr' ? 'चौकशी पाठवा' : 'Submit Inquiry'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openTool('qr-whatsapp')}
                  className="glass-spotlight glass-spotlight-surface px-4 py-2.5 rounded-xl text-[#061A40] text-xs font-semibold cursor-pointer"
                >
                  <span>{lang === 'mr' ? 'WhatsApp व UPI QR टूल उघडा' : 'Open WhatsApp & UPI QR Tool'}</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      {/* Quiet Frosted Aurora Footer */}
      <footer className="aurora-header border-t border-[#CBD8EE]/75 mt-12 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-xs text-[#334563]">
          <div className="flex items-start gap-3">
            <img
              src={CSC_KING_LOGO}
              alt="CSC King Logo"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-xl object-cover border border-[#D4AF37]/70 bg-[#001B63] shrink-0 mt-0.5"
            />
            <div className="space-y-1">
              <p className="font-display font-bold text-[#061A40]">
                © {new Date().getFullYear()} {lang === 'mr' ? 'CSC King, रणदिवेवाडी' : 'CSC King, Randivewadi'}
              </p>
            <p>
              {lang === 'mr'
                ? 'सर्व फोटो, PDF व प्रिंट टूल्स तुमच्या ब्राउझरमध्ये सुरक्षितपणे चालतात. ही स्वतंत्र केंद्र उपयोगी वेबसाईट असून अधिकृत शासकीय पोर्टलसाठी वरील अधिकृत लिंक्स वापरा.'
                : 'All photo, PDF and print utilities execute locally in your browser. Official government links above open verified external portals.'}
            </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium text-[#244577]">
            <Link to="/print-hub" className="font-bold text-[#0B1F3A] hover:text-[#1D4ED8] transition-colors">
              PRINT HUB
            </Link>
            <Link to="/marathi-lagnapatrika-maker" className="font-bold text-[#0A3282] hover:underline transition-colors">
              {lang === 'mr' ? 'मराठी लग्नपत्रिका मेकर' : 'Wedding Card Maker'}
            </Link>
            <Link to="/print-hub/track-order" className="hover:text-[#0A3282] transition-colors">
              {lang === 'mr' ? 'ऑर्डर ट्रॅक' : 'Track Order'}
            </Link>
            <a href="#tools" className="hover:text-[#0A3282] transition-colors">
              {lang === 'mr' ? 'टूल्स' : 'Tools'}
            </a>
            <a href="#print-hub" className="hover:text-[#0A3282] transition-colors">
              {lang === 'mr' ? 'स्मार्ट प्रिंट झोन' : 'Smart Print Zone'}
            </a>
            <a href="#services" className="hover:text-[#0A3282] transition-colors">
              {lang === 'mr' ? 'सेवा' : 'Services'}
            </a>
            <a href="#portals" className="hover:text-[#0A3282] transition-colors">
              {lang === 'mr' ? 'पोर्टल' : 'Portals'}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const [lang, setLang] = useState<Lang>('mr');
  const [activeTool, setActiveTool] = useState<ToolId | null>(null);
  const [cardPreset, setCardPreset] = useState<PvcCardPreset>('general');
  const [scannedCardTransfer, setScannedCardTransfer] = useState<TransferredCardImages | null>(null);

  // Throttled cursor-tracking coordinates for .glass-spotlight buttons (no layout thrash)
  useEffect(() => {
    let rafId = 0;
    let lastTarget: HTMLElement | null = null;
    let cachedRect: DOMRect | null = null;
    let lastX = 0;
    let lastY = 0;

    const flush = () => {
      rafId = 0;
      if (!lastTarget || !cachedRect) return;
      lastTarget.style.setProperty('--spot-x', `${(lastX - cachedRect.left).toFixed(0)}px`);
      lastTarget.style.setProperty('--spot-y', `${(lastY - cachedRect.top).toFixed(0)}px`);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const target = (e.target as HTMLElement | null)?.closest(
        '.glass-spotlight, #tool-workspace button'
      ) as HTMLElement | null;
      if (!target) {
        lastTarget = null;
        cachedRect = null;
        return;
      }
      if (target !== lastTarget) {
        lastTarget = target;
        cachedRect = target.getBoundingClientRect();
      }
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(flush);
    };

    const handleScroll = () => {
      cachedRect = null;
      lastTarget = null;
    };

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const handleSendToPvcPrint = (frontUrl?: string, backUrl?: string) => {
    setScannedCardTransfer({ frontUrl, backUrl, timestamp: Date.now() });
    setCardPreset('general');
    setActiveTool('pvc-card-print');
    navigate('/');
  };

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Dashboard
            lang={lang}
            setLang={setLang}
            activeTool={activeTool}
            setActiveTool={setActiveTool}
            cardPreset={cardPreset}
            setCardPreset={setCardPreset}
            scannedCardTransfer={scannedCardTransfer}
          />
        }
      />
      <Route
        path="/document-auto-crop"
        element={
          <Suspense
            fallback={
              <div className="aurora-canvas min-h-screen flex items-center justify-center p-6">
                <div className="aurora-glass-strong rounded-2xl px-6 py-4 text-sm font-bold text-[#0A3282]">
                  {lang === 'mr' ? 'Document Auto Crop पेज लोड होत आहे...' : 'Loading Document Auto Crop...'}
                </div>
              </div>
            }
          >
            <DocumentAutoCropPage
              lang={lang}
              onChangeLang={setLang}
              onSendToPvcPrint={handleSendToPvcPrint}
            />
          </Suspense>
        }
      />
      <Route
        path="/biodata-maker"
        element={
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
                <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-[#7A0C2E] shadow-xs">
                  {lang === 'mr' ? 'मराठी विवाह बायोडाटा मेकर लोड होत आहे...' : 'Loading Marathi Marriage Biodata Maker...'}
                </div>
              </div>
            }
          >
            <BioDataMakerPage lang={lang} onChangeLang={setLang} />
          </Suspense>
        }
      />
      <Route
        path="/job-resume-maker"
        element={
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
                <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 shadow-xs">
                  {lang === 'mr' ? 'नोकरी रेझ्युमे मेकर लोड होत आहे...' : 'Loading Job Resume Maker...'}
                </div>
              </div>
            }
          >
            <JobResumeMakerPage lang={lang} onChangeLang={setLang} />
          </Suspense>
        }
      />
      <Route
        path="/visiting-card-maker"
        element={
          <Suspense
            fallback={
              <div className="aurora-canvas min-h-screen flex items-center justify-center p-6">
                <div className="aurora-glass-strong rounded-2xl px-6 py-4 text-sm font-bold text-[#0A3282]">
                  {lang === 'mr' ? 'व्हिजिटिंग कार्ड मेकर लोड होत आहे...' : 'Loading Visiting Card Maker...'}
                </div>
              </div>
            }
          >
            <VisitingCardMakerPage lang={lang} onChangeLang={setLang} />
          </Suspense>
        }
      />
      <Route
        path="/marathi-lagnapatrika-maker"
        element={
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
                <div className="bg-white border border-[#E7DCCB] rounded-2xl px-6 py-4 text-sm font-bold text-[#7A0C2E] shadow-xs">
                  {lang === 'mr'
                    ? 'मराठी लग्नपत्रिका मेकर लोड होत आहे...'
                    : 'Loading Marathi Wedding Invitation Maker...'}
                </div>
              </div>
            }
          >
            <MarathiWeddingMakerPage lang={lang} onChangeLang={setLang} />
          </Suspense>
        }
      />
      <Route
        path="/wedding-invitation-maker"
        element={<Navigate to="/marathi-lagnapatrika-maker" replace />}
      />
      <Route
        path="/print-hub/*"
        element={
          <Suspense
            fallback={
              <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
                <div className="bg-white border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-[#0B1F3A] shadow-sm">
                  {lang === 'mr' ? 'PRINT HUB लोड होत आहे...' : 'Loading PRINT HUB...'}
                </div>
              </div>
            }
          >
            <PrintHubRouter lang={lang} onChangeLang={onChangeLang => setLang(onChangeLang)} />
          </Suspense>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
