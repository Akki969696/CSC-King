import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Briefcase,
  Check,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileCheck2,
  FileDown,
  FileHeart,
  GraduationCap,
  Image as ImageIcon,
  Palette,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type { Lang } from '../data/catalog';
import {
  OBJECTIVE_PRESETS,
  RESUME_TEMPLATES,
  SKILL_SUGGESTIONS,
  calculateResumeCompleteness,
  createBlankJobResume,
  createSampleJobResume,
  type JobResumeData,
  type ResumeEducationItem,
  type ResumeExperienceItem,
  type ResumeFontScale,
  type ResumePhotoShape,
  type ResumeProjectItem,
  type ResumeTemplate,
  type ResumeTemplateId,
} from '../data/resumeTemplates';
import { JobResumePreview } from '../components/tools/JobResumePreview';
import {
  exportJobResumeJpg,
  exportJobResumePdfBytes,
  exportJobResumePng,
} from '../utils/jobResumeCanvas';
import { useMakerDownloadGate } from '../hooks/useMakerDownloadGate';
import {
  MakerDownloadGateModal,
  MakerOwnerFreeBadge,
} from '../components/MakerDownloadGateModal';

interface JobResumeMakerPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

type ResumeTab = 'profile' | 'education' | 'experience' | 'skills' | 'projects' | 'declaration';

const DRAFT_STORAGE_KEY = 'randivewadi_job_resume_draft_v1';

const ACCENT_SWATCHES = [
  { labelMr: 'मूळ रंग', labelEn: 'Default', color: null as string | null },
  { labelMr: 'रॉयल निळा', labelEn: 'Blue', color: '#2563EB' },
  { labelMr: 'नेव्ही', labelEn: 'Navy', color: '#1E3A5F' },
  { labelMr: 'टील', labelEn: 'Teal', color: '#0D9488' },
  { labelMr: 'इंडिगो', labelEn: 'Indigo', color: '#4F46E5' },
  { labelMr: 'स्लेट', labelEn: 'Slate', color: '#334155' },
  { labelMr: 'बरगंडी', labelEn: 'Crimson', color: '#9F1239' },
];

function loadResumeDraft(): JobResumeData {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return createSampleJobResume('english');
    const parsed = JSON.parse(raw) as Partial<JobResumeData>;
    const sample = createSampleJobResume('english');
    return {
      ...sample,
      ...parsed,
      education: Array.isArray(parsed.education) ? parsed.education : sample.education,
      experience: Array.isArray(parsed.experience) ? parsed.experience : sample.experience,
      skills: Array.isArray(parsed.skills) ? parsed.skills : sample.skills,
      projects: Array.isArray(parsed.projects) ? parsed.projects : sample.projects,
    };
  } catch {
    return createSampleJobResume('english');
  }
}

export const JobResumeMakerPage: React.FC<JobResumeMakerPageProps> = ({
  lang,
  onChangeLang,
}) => {
  const isMr = lang === 'mr';
  const downloadGate = useMakerDownloadGate('job-resume-maker');
  const [data, setData] = useState<JobResumeData>(loadResumeDraft);
  const [templateId, setTemplateId] = useState<ResumeTemplateId>('ats-classic');
  const [customAccent, setCustomAccent] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ResumeTab>('profile');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [newSkillText, setNewSkillText] = useState('');
  const [isExporting, setIsExporting] = useState<'pdf' | 'jpg' | 'png' | null>(null);
  const [exportNotice, setExportNotice] = useState('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    try {
      const toStore: JobResumeData = {
        ...data,
        photoDataUrl:
          data.photoDataUrl && data.photoDataUrl.length < 350_000
            ? data.photoDataUrl
            : null,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore quota errors
    }
  }, [data]);

  const baseTemplate = useMemo(
    () => RESUME_TEMPLATES.find((t) => t.id === templateId) || RESUME_TEMPLATES[0],
    [templateId]
  );

  const activeTemplate: ResumeTemplate = useMemo(() => {
    if (!customAccent) return baseTemplate;
    return {
      ...baseTemplate,
      accent: customAccent,
      primary:
        baseTemplate.layout === 'header-band' || baseTemplate.layout === 'sidebar-left'
          ? customAccent
          : baseTemplate.primary,
    };
  }, [baseTemplate, customAccent]);

  const completeness = useMemo(() => calculateResumeCompleteness(data), [data]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setExportNotice(
        isMr ? 'कृपया वैध JPG किंवा PNG फोटो निवडा.' : 'Please select a valid JPG or PNG photo.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setData((prev) => ({
          ...prev,
          photoDataUrl: reader.result as string,
          showPhoto: true,
        }));
        setExportNotice('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const getFileBaseName = () => {
    const clean = (data.fullName || 'Job_Resume')
      .replace(/[^\u0900-\u097Fa-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 40);
    return clean || 'Job_Resume';
  };

  const runPdfExport = async () => {
    setIsExporting('pdf');
    setExportNotice('');
    try {
      const bytes = await exportJobResumePdfBytes(data, activeTemplate);
      const blob = new Blob([new Uint8Array(bytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFileBaseName()}_Resume_A4.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setExportNotice(
        isMr
          ? 'HD A4 रेझ्युमे PDF यशस्वीरित्या डाउनलोड झाली!'
          : 'HD A4 Resume PDF downloaded successfully!'
      );
    } catch {
      setExportNotice(
        isMr ? 'PDF तयार करताना अडचण आली.' : 'Could not generate PDF. Please try again.'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadPdf = () => {
    void downloadGate.requestDownload('pdf', runPdfExport);
  };

  const runJpgExport = async () => {
    setIsExporting('jpg');
    setExportNotice('');
    try {
      const url = await exportJobResumeJpg(data, activeTemplate);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFileBaseName()}_Resume_A4.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNotice(
        isMr ? 'HD JPG रेझ्युमे इमेज डाउनलोड झाली!' : 'HD JPG Resume downloaded!'
      );
    } catch {
      setExportNotice(
        isMr ? 'JPG तयार करताना अडचण आली.' : 'Could not generate JPG.'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadJpg = () => {
    void downloadGate.requestDownload('jpg', runJpgExport);
  };

  const runPngExport = async () => {
    setIsExporting('png');
    setExportNotice('');
    try {
      const url = await exportJobResumePng(data, activeTemplate);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFileBaseName()}_Resume_A4.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNotice(
        isMr ? 'HD PNG रेझ्युमे इमेज डाउनलोड झाली!' : 'HD PNG Resume downloaded!'
      );
    } catch {
      setExportNotice(
        isMr ? 'PNG तयार करताना अडचण आली.' : 'Could not generate PNG.'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadPng = () => {
    void downloadGate.requestDownload('png', runPngExport);
  };

  const handlePrintResume = () => {
    void downloadGate.requestDownload('print', () => {
      window.print();
    });
  };

  // List helpers
  const updateEducation = (id: string, patch: Partial<ResumeEducationItem>) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addEducation = () => {
    setData((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        { id: `edu-${Date.now()}`, degree: '', institute: '', year: '', score: '' },
      ],
    }));
  };

  const removeEducation = (id: string) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.filter((e) => e.id !== id),
    }));
  };

  const moveEducation = (index: number, dir: -1 | 1) => {
    setData((prev) => {
      const list = [...prev.education];
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(index, 1);
      list.splice(target, 0, item);
      return { ...prev, education: list };
    });
  };

  const updateExperience = (id: string, patch: Partial<ResumeExperienceItem>) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const addExperience = () => {
    setData((prev) => ({
      ...prev,
      showExperience: true,
      experience: [
        ...prev.experience,
        { id: `exp-${Date.now()}`, role: '', company: '', duration: '', location: '', highlights: '' },
      ],
    }));
  };

  const removeExperience = (id: string) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.filter((e) => e.id !== id),
    }));
  };

  const moveExperience = (index: number, dir: -1 | 1) => {
    setData((prev) => {
      const list = [...prev.experience];
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(index, 1);
      list.splice(target, 0, item);
      return { ...prev, experience: list };
    });
  };

  const addSkill = (raw: string) => {
    const cleaned = raw.trim();
    if (!cleaned) return;
    setData((prev) => {
      if (prev.skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) return prev;
      return { ...prev, showSkills: true, skills: [...prev.skills, cleaned] };
    });
    setNewSkillText('');
  };

  const removeSkill = (skill: string) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const updateProject = (id: string, patch: Partial<ResumeProjectItem>) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const addProject = () => {
    setData((prev) => ({
      ...prev,
      showProjects: true,
      projects: [
        ...prev.projects,
        { id: `proj-${Date.now()}`, title: '', subtitle: '', description: '' },
      ],
    }));
  };

  const removeProject = (id: string) => {
    setData((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
  };

  const tabs: { id: ResumeTab; labelMr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'profile', labelMr: 'प्रोफाइल व उद्दिष्ट', labelEn: 'Profile', icon: <User className="w-3.5 h-3.5" /> },
    { id: 'education', labelMr: 'शिक्षण', labelEn: 'Education', icon: <GraduationCap className="w-3.5 h-3.5" /> },
    { id: 'experience', labelMr: 'अनुभव', labelEn: 'Experience', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { id: 'skills', labelMr: 'कौशल्ये', labelEn: 'Skills', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'projects', labelMr: 'प्रकल्प/प्रमाणपत्रे', labelEn: 'Projects', icon: <Award className="w-3.5 h-3.5" /> },
    { id: 'declaration', labelMr: 'इतर व घोषणापत्र', labelEn: 'Declaration', icon: <FileCheck2 className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold text-slate-700 hover:text-blue-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{isMr ? 'सेवा केंद्र' : 'Home'}</span>
            </Link>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-slate-900 text-sky-300 flex items-center justify-center shrink-0">
                <Briefcase className="w-4 h-4" />
              </div>
              <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
                {isMr ? 'नोकरी रेझ्युमे मेकर (Job CV)' : 'Professional Job Resume Maker'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                  isMr ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                  !isMr ? 'bg-slate-900 text-white' : 'text-slate-600'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting !== null}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shadow-sm transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-4 h-4 text-sky-300" />
              <span>
                {isExporting === 'pdf'
                  ? isMr
                    ? 'तयार होत आहे...'
                    : 'Generating...'
                  : downloadGate.isAdmin
                  ? isMr
                    ? 'PDF डाउनलोड (मोफत)'
                    : 'PDF Download (Free)'
                  : isMr
                  ? 'PDF डाउनलोड (₹2)'
                  : 'Download PDF (₹2)'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1340px] w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-6">
        {/* Hero Header + Presets + Marriage Biodata Cross-Link */}
        <section className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold tracking-wide text-blue-700 uppercase">
                  {isMr
                    ? 'नोकरी, बँक, IT व शासकीय अर्जांसाठी · ATS फ्रेंडली · डाउनलोड फक्त ₹2'
                    : 'ATS-Friendly CV Builder · Free Editor · ₹2 HD A4 PDF Download'}
                </p>
                <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                {isMr
                  ? 'प्रोफेशनल नोकरी रेझ्युमे मेकर (Job Resume / CV)'
                  : 'Build a Job-Winning Resume in Minutes'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isMr
                  ? 'शिक्षण, कामाचा अनुभव, प्रमुख कौशल्ये (MS-CIT, Tally, Typing), प्रकल्प व घोषणापत्रासह स्वच्छ ATS-रेडी रेझ्युमे तयार करा. ५ व्यावसायिक टेम्पलेट्समधून निवडा आणि फक्त ₹2 मध्ये HD A4 PDF डाउनलोड करा.'
                  : 'Create structured, recruiter-ready resumes with Education, Work Experience, Skills, Projects/Certifications, and signed Declaration. Pick from 5 clean layouts and export A4 PDF for ₹2.'}
              </p>

              {/* Quick Sample Presets */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-bold text-slate-500 mr-1">
                  {isMr ? 'झटपट नमुना:' : 'Load preset:'}
                </span>
                <button
                  type="button"
                  onClick={() => setData(createSampleJobResume('english'))}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-50 text-blue-900 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                >
                  {isMr ? 'अनुभवी (English)' : 'Experienced (EN)'}
                </button>
                <button
                  type="button"
                  onClick={() => setData(createSampleJobResume('fresher'))}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-900 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                >
                  {isMr ? 'फ्रेशर (Fresher)' : 'Fresher Graduate'}
                </button>
                <button
                  type="button"
                  onClick={() => setData(createSampleJobResume('marathi'))}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 cursor-pointer"
                >
                  {isMr ? 'मराठी नोकरी नमुना' : 'Marathi CV Sample'}
                </button>
                <button
                  type="button"
                  onClick={() => setData(createBlankJobResume())}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{isMr ? 'रिकामे करा' : 'Blank'}</span>
                </button>
              </div>
            </div>

            <div className="w-full lg:w-80 shrink-0 space-y-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700">
                    {isMr ? 'रेझ्युमे पूर्णता' : 'Resume Completeness'}
                  </span>
                  <span className="font-mono text-blue-700">
                    {completeness.percent}% ({completeness.filled}/{completeness.total})
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-blue-600"
                    style={{ width: `${completeness.percent}%` }}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>
                    {isMr
                      ? '१००% खाजगी — सर्व डेटा तुमच्याच ब्राउझरमध्ये'
                      : '100% Private — Stored locally in your browser'}
                  </span>
                </div>
              </div>

              <Link
                to="/biodata-maker"
                className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <FileHeart className="w-4 h-4 text-amber-200 shrink-0" />
                  <span>
                    {isMr
                      ? 'विवाह बायोडाटा हवा? विवाह बायोडाटा मेकर उघडा'
                      : 'Need Marriage Biodata? Open Biodata Maker'}
                  </span>
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </Link>
            </div>
          </div>
        </section>

        {/* SECTION 1: 5 Professional Resume Templates */}
        <section className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                {isMr
                  ? '१. नोकरी रेझ्युमे टेम्पलेट निवडा (५ प्रोफेशनल फॉरमॅट्स)'
                  : '1. Choose a Resume Template (5 Free Layouts)'}
              </h2>
              <p className="text-xs text-slate-500">
                {isMr
                  ? 'टेम्पलेट बदलताच उजवीकडील लाईव्ह A4 रेझ्युमे लगेच अपडेट होतो.'
                  : 'Switch layouts anytime without losing your entered content.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Document Language Toggle */}
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                <button
                  type="button"
                  onClick={() => setData((prev) => ({ ...prev, docLang: 'en' }))}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    data.docLang === 'en' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  English CV
                </button>
                <button
                  type="button"
                  onClick={() => setData((prev) => ({ ...prev, docLang: 'mr' }))}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    data.docLang === 'mr' ? 'bg-slate-900 text-white' : 'text-slate-600'
                  }`}
                >
                  मराठी रेझ्युमे
                </button>
              </div>

              {/* Accent Swatches */}
              <div className="flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-slate-500" />
                {ACCENT_SWATCHES.map((sw) => (
                  <button
                    key={sw.labelEn}
                    type="button"
                    onClick={() => setCustomAccent(sw.color)}
                    title={isMr ? sw.labelMr : sw.labelEn}
                    className={`h-6 px-2 rounded-md text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                      customAccent === sw.color
                        ? 'border-slate-900 ring-2 ring-blue-500/30 bg-white'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    {sw.color ? (
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{ backgroundColor: sw.color }}
                      />
                    ) : (
                      <span>{isMr ? 'मूळ' : 'Auto'}</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {RESUME_TEMPLATES.map((tpl) => {
              const selected = tpl.id === templateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    setTemplateId(tpl.id);
                    setCustomAccent(null);
                  }}
                  className={`text-left rounded-xl p-2.5 border transition-all cursor-pointer flex flex-col gap-2 ${
                    selected
                      ? 'bg-blue-50/50 border-blue-600 ring-2 ring-blue-600/20 shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {/* Realistic Mini CV Layout Wireframe */}
                  <div className="relative w-full aspect-[210/140] rounded-lg bg-white border border-slate-200 overflow-hidden p-2 flex flex-col gap-1.5">
                    {tpl.layout === 'sidebar-left' ? (
                      <div className="grid grid-cols-12 gap-1.5 h-full">
                        <div
                          className="col-span-4 rounded-xs p-1.5 space-y-1"
                          style={{ backgroundColor: tpl.sidebarBg }}
                        >
                          <div className="h-2 rounded-xs w-4/5" style={{ backgroundColor: tpl.primary }} />
                          <div className="h-1 rounded-xs w-3/4 bg-slate-300" />
                          <div className="h-1 rounded-xs w-full bg-slate-300" />
                          <div className="h-1 rounded-xs w-2/3 bg-slate-300" />
                        </div>
                        <div className="col-span-8 space-y-1.5 p-0.5">
                          <div className="h-1.5 rounded-xs w-2/5" style={{ backgroundColor: tpl.accent }} />
                          <div className="h-1 rounded-xs w-full bg-slate-200" />
                          <div className="h-1 rounded-xs w-5/6 bg-slate-200" />
                          <div className="h-1.5 rounded-xs w-2/5 mt-1" style={{ backgroundColor: tpl.accent }} />
                          <div className="h-1 rounded-xs w-full bg-slate-200" />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div
                          className="rounded-xs p-1.5 space-y-1"
                          style={{
                            backgroundColor:
                              tpl.layout === 'header-band' ? tpl.primary : 'transparent',
                            borderBottom:
                              tpl.layout !== 'header-band' ? `1.5px solid ${tpl.accent}` : undefined,
                          }}
                        >
                          <div
                            className="h-2 rounded-xs w-1/2"
                            style={{
                              backgroundColor: tpl.layout === 'header-band' ? '#FFFFFF' : tpl.primary,
                            }}
                          />
                          <div
                            className="h-1 rounded-xs w-1/3"
                            style={{
                              backgroundColor: tpl.layout === 'header-band' ? '#BAE6FD' : tpl.accent,
                            }}
                          />
                        </div>
                        <div className="space-y-1 px-1">
                          <div className="h-1.5 rounded-xs w-1/3" style={{ backgroundColor: tpl.accent }} />
                          <div className="h-1 rounded-xs w-full bg-slate-200" />
                          <div className="h-1 rounded-xs w-5/6 bg-slate-200" />
                          {tpl.layout === 'govt-box' ? (
                            <div className="grid grid-cols-3 gap-0.5 pt-1">
                              <div className="h-2.5 border border-slate-300 bg-slate-100" />
                              <div className="h-2.5 border border-slate-300 bg-slate-100" />
                              <div className="h-2.5 border border-slate-300 bg-slate-100" />
                            </div>
                          ) : (
                            <div className="h-1 rounded-xs w-4/6 bg-slate-200" />
                          )}
                        </div>
                      </>
                    )}
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center">
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-slate-900 truncate">
                      {isMr ? tpl.nameMr : tpl.nameEn}
                    </p>
                    <p className="text-[10.5px] text-slate-500 truncate">
                      {isMr ? tpl.subtitleMr : tpl.subtitleEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Mobile Edit / Preview Switcher */}
        <div className="lg:hidden no-print sticky top-16 z-30 bg-[#F8FAFC]/95 backdrop-blur py-2">
          <div className="grid grid-cols-2 gap-2 p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
            <button
              type="button"
              onClick={() => setMobilePane('edit')}
              className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                mobilePane === 'edit' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              {isMr ? 'माहिती भरा (Editor)' : 'Edit Resume'}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer ${
                mobilePane === 'preview' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              {isMr ? 'लाईव्ह प्रिव्ह्यू व डाउनलोड' : 'Live Preview & Download'}
            </button>
          </div>
        </div>

        {/* SECTION 2: 2-Column Resume Editor & Live Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: 6-Tab Job Resume Editor */}
          <div
            className={`no-print lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5 ${
              mobilePane === 'preview' ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                {isMr ? '२. रेझ्युमे तपशील भरा' : '2. Fill Resume Sections'}
              </h2>
              <div className="inline-flex items-center gap-1">
                {(
                  [
                    { id: 'compact', label: isMr ? 'लहान' : 'S' },
                    { id: 'standard', label: isMr ? 'मध्यम' : 'M' },
                    { id: 'large', label: isMr ? 'मोठा' : 'L' },
                  ] as { id: ResumeFontScale; label: string }[]
                ).map((fs) => (
                  <button
                    key={fs.id}
                    type="button"
                    onClick={() => setData((prev) => ({ ...prev, fontSize: fs.id }))}
                    className={`px-2 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                      data.fontSize === fs.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    {fs.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 6 Section Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{isMr ? tab.labelMr : tab.labelEn}</span>
                </button>
              ))}
            </div>

            {/* TAB 1: Profile & Career Objective */}
            {activeTab === 'profile' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {isMr ? 'संपूर्ण नाव (Full Name)' : 'Full Name'}
                    </label>
                    <input
                      type="text"
                      value={data.fullName}
                      onChange={(e) => setData((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder={isMr ? 'उदा. आदित्य प्रकाश देशमुख' : 'e.g. Aditya Prakash Deshmukh'}
                      className="w-full px-3 py-2 text-sm font-semibold border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {isMr ? 'पदाचे शीर्षक (Job Title / Headline)' : 'Target Role / Headline'}
                    </label>
                    <input
                      type="text"
                      value={data.jobTitle}
                      onChange={(e) => setData((p) => ({ ...p, jobTitle: e.target.value }))}
                      placeholder={isMr ? 'उदा. Accounts & Office Executive' : 'e.g. Operations Executive'}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {isMr ? 'मोबाईल नंबर' : 'Phone Number'}
                    </label>
                    <input
                      type="text"
                      value={data.phone}
                      onChange={(e) => setData((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="+91 98220 00000"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {isMr ? 'ई-मेल (Email)' : 'Email Address'}
                    </label>
                    <input
                      type="email"
                      value={data.email}
                      onChange={(e) => setData((p) => ({ ...p, email: e.target.value }))}
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {isMr ? 'शहर / पत्ता' : 'City / Location'}
                    </label>
                    <input
                      type="text"
                      value={data.location}
                      onChange={(e) => setData((p) => ({ ...p, location: e.target.value }))}
                      placeholder="Pune, Maharashtra"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {isMr ? 'LinkedIn / पोर्टफोलिओ (ऐच्छिक)' : 'LinkedIn / Portfolio (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={data.linkedin}
                      onChange={(e) => setData((p) => ({ ...p, linkedin: e.target.value }))}
                      placeholder="linkedin.com/in/your-name"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    />
                  </div>
                </div>

                {/* Optional Photo Upload */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-800">
                      {isMr ? 'पासपोर्ट फोटो (ऐच्छिक)' : 'Passport Photo (Optional)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setData((p) => ({ ...p, showPhoto: !p.showPhoto }))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        data.showPhoto ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {data.showPhoto
                        ? isMr
                          ? 'फोटो चालू'
                          : 'Photo On'
                        : isMr
                        ? 'फोटो बंद'
                        : 'Photo Off'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <input
                      ref={photoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{data.photoDataUrl ? (isMr ? 'फोटो बदला' : 'Change') : isMr ? 'फोटो अपलोड करा' : 'Upload Photo'}</span>
                    </button>
                    {data.photoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setData((p) => ({ ...p, photoDataUrl: null }))}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer"
                      >
                        {isMr ? 'काढा' : 'Remove'}
                      </button>
                    )}
                    <div className="flex items-center gap-1.5 ml-auto">
                      {(
                        [
                          { id: 'circle', label: isMr ? 'वर्तुळ' : 'Circle' },
                          { id: 'square', label: isMr ? 'चौकोनी' : 'Square' },
                        ] as { id: ResumePhotoShape; label: string }[]
                      ).map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => setData((p) => ({ ...p, photoShape: sh.id }))}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                            data.photoShape === sh.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-600 border-slate-200'
                          }`}
                        >
                          {sh.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Career Objective + 1-Click Presets */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-extrabold text-slate-800">
                      {isMr ? 'करिअर उद्दिष्ट (Career Objective / Summary)' : 'Career Objective / Summary'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setData((p) => ({ ...p, showObjective: !p.showObjective }))}
                      className="text-[11px] font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {data.showObjective ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{data.showObjective ? (isMr ? 'दाखवा' : 'Visible') : isMr ? 'लपवले' : 'Hidden'}</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={data.careerObjective}
                    onChange={(e) => setData((p) => ({ ...p, careerObjective: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                    placeholder={isMr ? 'तुमचे करिअर उद्दिष्ट लिहा किंवा खालील तयार नमुना निवडा...' : 'Write your career summary or pick a preset below...'}
                  />
                  <div className="flex flex-wrap gap-1.5">
                    <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1 mr-1">
                      <Sparkles className="w-3 h-3 text-blue-600" />
                      {isMr ? 'तयार नमुने:' : 'Presets:'}
                    </span>
                    {OBJECTIVE_PRESETS.map((preset) => (
                      <button
                        key={preset.labelEn}
                        type="button"
                        onClick={() => setData((p) => ({ ...p, careerObjective: preset.text, showObjective: true }))}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-800 border border-slate-200 cursor-pointer"
                      >
                        {isMr ? preset.labelMr : preset.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Education */}
            {activeTab === 'education' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-600">
                    {isMr ? 'सर्वोच्च पदवीपासून खाली क्रमाने भरा (उदा. पदवी, १२वी, १०वी)' : 'List highest qualification first (Degree, 12th, 10th)'}
                  </p>
                  <button
                    type="button"
                    onClick={addEducation}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isMr ? 'शिक्षण जोडा' : 'Add Education'}</span>
                  </button>
                </div>

                {data.education.map((edu, idx) => (
                  <div key={edu.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">
                        #{idx + 1} {edu.degree || (isMr ? 'शैक्षणिक तपशील' : 'Qualification')}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveEducation(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveEducation(idx, 1)}
                          disabled={idx === data.education.length - 1}
                          className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeEducation(edu.id)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={edu.degree}
                        onChange={(e) => updateEducation(edu.id, { degree: e.target.value })}
                        placeholder={isMr ? 'पदवी / परीक्षा (उदा. B.Com, HSC)' : 'Degree / Exam (e.g. BCA, HSC)'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={edu.institute}
                        onChange={(e) => updateEducation(edu.id, { institute: e.target.value })}
                        placeholder={isMr ? 'विद्यापीठ / मंडळ' : 'University / Board'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={edu.year}
                        onChange={(e) => updateEducation(edu.id, { year: e.target.value })}
                        placeholder={isMr ? 'उत्तीर्ण वर्ष (उदा. 2024)' : 'Passing Year (e.g. 2024)'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={edu.score}
                        onChange={(e) => updateEducation(edu.id, { score: e.target.value })}
                        placeholder={isMr ? 'टक्केवारी / CGPA (उदा. 78.5%)' : 'Percentage / CGPA (e.g. 78.5%)'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: Work Experience */}
            {activeTab === 'experience' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => setData((p) => ({ ...p, showExperience: !p.showExperience }))}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                      data.showExperience
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600 border border-slate-200'
                    }`}
                  >
                    {data.showExperience ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>
                      {data.showExperience
                        ? isMr
                          ? 'अनुभव विभाग चालू (फ्रेशर असल्यास बंद करा)'
                          : 'Experience Visible (Hide for Freshers)'
                        : isMr
                        ? 'अनुभव विभाग लपवलेला (Fresher Mode)'
                        : 'Experience Hidden (Fresher Mode)'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={addExperience}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isMr ? 'अनुभव जोडा' : 'Add Role'}</span>
                  </button>
                </div>

                {data.experience.length === 0 && (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    {isMr
                      ? 'सध्या कोणताही अनुभव जोडलेला नाही. फ्रेशर उमेदवार हा विभाग बंद ठेवू शकतात किंवा इंटर्नशिप जोडू शकतात.'
                      : 'No experience entries yet. Freshers can keep this hidden or add internships.'}
                  </p>
                )}

                {data.experience.map((exp, idx) => (
                  <div key={exp.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">
                        #{idx + 1} {exp.role || (isMr ? 'नोकरीचा अनुभव' : 'Work Role')}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveExperience(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveExperience(idx, 1)}
                          disabled={idx === data.experience.length - 1}
                          className="p-1 rounded hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExperience(exp.id)}
                          className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={exp.role}
                        onChange={(e) => updateExperience(exp.id, { role: e.target.value })}
                        placeholder={isMr ? 'पदाचे नाव (उदा. Office Executive)' : 'Job Title'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={exp.company}
                        onChange={(e) => updateExperience(exp.id, { company: e.target.value })}
                        placeholder={isMr ? 'कंपनी / संस्थेचे नाव' : 'Company / Organization'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={exp.duration}
                        onChange={(e) => updateExperience(exp.id, { duration: e.target.value })}
                        placeholder={isMr ? 'कालावधी (उदा. Jul 2022 – Present)' : 'Duration (e.g. 2022 – Present)'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={exp.location}
                        onChange={(e) => updateExperience(exp.id, { location: e.target.value })}
                        placeholder={isMr ? 'शहर (उदा. Pune)' : 'City / Location'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <textarea
                      rows={3}
                      value={exp.highlights}
                      onChange={(e) => updateExperience(exp.id, { highlights: e.target.value })}
                      placeholder={isMr ? 'प्रमुख जबाबदाऱ्या व कामगिरी थोडक्यात लिहा...' : 'Key responsibilities & achievements...'}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* TAB 4: Skills */}
            {activeTab === 'skills' && (
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSkill(newSkillText);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={newSkillText}
                    onChange={(e) => setNewSkillText(e.target.value)}
                    placeholder={isMr ? 'नवीन कौशल्य लिहा (उदा. Tally Prime, Excel)...' : 'Add a skill (e.g. Tally Prime, React)...'}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    {isMr ? 'जोडा' : 'Add'}
                  </button>
                </form>

                {/* Active Skills */}
                <div className="flex flex-wrap gap-2">
                  {data.skills.map((sk) => (
                    <span
                      key={sk}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-900 border border-blue-200 text-xs font-bold"
                    >
                      <span>{sk}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(sk)}
                        className="hover:text-rose-700 cursor-pointer"
                        aria-label={`Remove ${sk}`}
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  ))}
                  {data.skills.length === 0 && (
                    <p className="text-xs text-slate-500">
                      {isMr ? 'खालील लोकप्रिय कौशल्यांमधून एका क्लिकवर निवडा.' : 'Tap any suggested skill below to add it.'}
                    </p>
                  )}
                </div>

                {/* 1-Click Skill Suggestions */}
                <div className="pt-3 border-t border-slate-200 space-y-2">
                  <p className="text-xs font-bold text-slate-600">
                    {isMr ? 'लोकप्रिय नोकरी कौशल्ये (एका क्लिकवर जोडा):' : 'Quick Add Popular Skills:'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {SKILL_SUGGESTIONS.filter(
                      (s) => !data.skills.some((existing) => existing.toLowerCase() === s.toLowerCase())
                    ).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => addSkill(s)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3 h-3 text-blue-600" />
                        <span>{s}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: Projects & Certifications */}
            {activeTab === 'projects' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-600">
                    {isMr ? 'MS-CIT, GCC-TBC टायपिंग, Tally प्रमाणपत्रे किंवा कॉलेज प्रकल्प जोडा' : 'Add certifications (MS-CIT, Tally, Typing) or projects'}
                  </p>
                  <button
                    type="button"
                    onClick={addProject}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isMr ? 'नवीन जोडा' : 'Add Item'}</span>
                  </button>
                </div>

                {data.projects.map((proj, idx) => (
                  <div key={proj.id} className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">
                        #{idx + 1} {proj.title || (isMr ? 'प्रकल्प / प्रमाणपत्र' : 'Project / Cert')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeProject(proj.id)}
                        className="p-1 rounded text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={proj.title}
                        onChange={(e) => updateProject(proj.id, { title: e.target.value })}
                        placeholder={isMr ? 'शीर्षक (उदा. MS-CIT / Final Year Project)' : 'Title'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                      <input
                        type="text"
                        value={proj.subtitle}
                        onChange={(e) => updateProject(proj.id, { subtitle: e.target.value })}
                        placeholder={isMr ? 'संस्था व वर्ष (उदा. MKCL · 2023)' : 'Organization & Year'}
                        className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={proj.description}
                      onChange={(e) => updateProject(proj.id, { description: e.target.value })}
                      placeholder={isMr ? 'थोडक्यात माहिती...' : 'Short description...'}
                      className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                ))}
              </div>
            )}

            {/* TAB 6: Languages, Personal Info & Declaration */}
            {activeTab === 'declaration' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {isMr ? 'अवगत भाषा (Languages Known)' : 'Languages Known'}
                  </label>
                  <input
                    type="text"
                    value={data.languagesKnown}
                    onChange={(e) => setData((p) => ({ ...p, languagesKnown: e.target.value }))}
                    placeholder="Marathi, Hindi, English"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800">
                      {isMr ? 'संक्षिप्त वैयक्तिक माहिती (ऐच्छिक)' : 'Personal Details (Optional)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setData((p) => ({ ...p, showPersonal: !p.showPersonal }))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        data.showPersonal ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {data.showPersonal ? (isMr ? 'दाखवा' : 'Shown') : isMr ? 'बंद' : 'Hidden'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={data.dob}
                      onChange={(e) => setData((p) => ({ ...p, dob: e.target.value }))}
                      placeholder={isMr ? 'जन्मतारीख (उदा. 22 Nov 1999)' : 'Date of Birth'}
                      className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={data.maritalStatus}
                      onChange={(e) => setData((p) => ({ ...p, maritalStatus: e.target.value }))}
                      placeholder={isMr ? 'वैवाहिक स्थिती' : 'Marital Status'}
                      className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={data.nationality}
                      onChange={(e) => setData((p) => ({ ...p, nationality: e.target.value }))}
                      placeholder={isMr ? 'राष्ट्रीयत्व (Indian)' : 'Nationality'}
                      className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={data.hobbies}
                      onChange={(e) => setData((p) => ({ ...p, hobbies: e.target.value }))}
                      placeholder={isMr ? 'छंद (Hobbies)' : 'Hobbies'}
                      className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-800">
                      {isMr ? 'घोषणापत्र व स्वाक्षरी (Declaration)' : 'Declaration & Sign-off'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setData((p) => ({ ...p, showDeclaration: !p.showDeclaration }))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        data.showDeclaration ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {data.showDeclaration ? (isMr ? 'दाखवा' : 'Shown') : isMr ? 'बंद' : 'Hidden'}
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={data.declarationText}
                    onChange={(e) => setData((p) => ({ ...p, declarationText: e.target.value }))}
                    className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={data.place}
                      onChange={(e) => setData((p) => ({ ...p, place: e.target.value }))}
                      placeholder={isMr ? 'ठिकाण (Place)' : 'Place'}
                      className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                    <input
                      type="text"
                      value={data.date}
                      onChange={(e) => setData((p) => ({ ...p, date: e.target.value }))}
                      placeholder={isMr ? 'दिनांक (Date)' : 'Date'}
                      className="px-3 py-1.5 text-xs sm:text-sm bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT: Sticky Live A4 Resume Preview + Free Download Bar */}
          <div
            className={`lg:col-span-6 lg:sticky lg:top-20 space-y-4 ${
              mobilePane === 'edit' ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {isMr
                      ? downloadGate.isAdmin
                        ? '३. लाईव्ह A4 रेझ्युमे व मोफत डाउनलोड (Owner)'
                        : '३. लाईव्ह A4 रेझ्युमे व डाउनलोड (₹2)'
                      : downloadGate.isAdmin
                      ? '3. Live A4 Resume & Free Export (Owner)'
                      : '3. Live A4 Resume & Export (₹2)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isMr
                      ? `टेम्पलेट: ${activeTemplate.nameMr} · ${downloadGate.isAdmin ? 'Owner मोफत' : 'प्रत्येक डाउनलोड ₹2'} · वॉटरमार्क नाही`
                      : `Template: ${activeTemplate.nameEn} · ${downloadGate.isAdmin ? 'Owner Free' : '₹2 per download'} · No Watermark`}
                  </p>
                </div>
                <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isExporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <FileDown className="w-4 h-4 text-sky-300 shrink-0" />
                  <span>{isExporting === 'pdf' ? '...' : 'HD A4 PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJpg}
                  disabled={isExporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  <span>{isExporting === 'jpg' ? '...' : 'HD JPG'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={isExporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>{isExporting === 'png' ? '...' : 'HD PNG'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintResume}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span>{isMr ? 'थेट A4 प्रिंट' : 'Print A4'}</span>
                </button>
              </div>

              {exportNotice && (
                <p className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                  {exportNotice}
                </p>
              )}
            </div>

            <div id="printable-biodata-sheet" className="w-full max-w-[680px] mx-auto">
              <JobResumePreview data={data} template={activeTemplate} />
            </div>
          </div>
        </section>
      </main>

      <MakerDownloadGateModal toolId="job-resume-maker" lang={lang} gate={downloadGate} />
    </div>
  );
};
