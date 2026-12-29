import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Briefcase,
  Check,
  ChevronDown,
  Download,
  Eraser,
  Eye,
  EyeOff,
  FileDown,
  FileHeart,
  FileJson,
  FolderOpen,
  Image as ImageIcon,
  Maximize2,
  Palette,
  Phone,
  Plus,
  Printer,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import type { Lang } from '../data/catalog';
import {
  BIODATA_FONTS,
  BIODATA_TEMPLATES,
  BIODATA_TEMPLATE_CATEGORIES,
  DEITY_OPTIONS,
  MANDALA_WATERMARKS,
  MANTRA_PRESETS,
  QUICK_FIELD_SUGGESTIONS,
  TITLE_PRESETS,
  calculateBiodataCompleteness,
  createBlankMarathiBiodata,
  createSampleMarathiBiodata,
  filterBiodataTemplates,
  isIllustratedTemplate,
  resolveWatermarkId,
  type BiodataField,
  type BiodataFontId,
  type BiodataTemplate,
  type BiodataTemplateCategory,
  type FontSizeScale,
  type MandalaWatermarkId,
  type MarathiBiodataData,
  type PhotoShape,
} from '../data/biodataTemplates';
import { resolveBiodataArtwork } from '../data/biodataWeddingAssets';
import { MarathiBiodataPreview } from '../components/tools/MarathiBiodataPreview';
import { MandalaWatermarkSvg } from '../components/tools/MandalaWatermarkSvg';
import { useMakerDownloadGate } from '../hooks/useMakerDownloadGate';
import {
  MakerDownloadGateModal,
  MakerOwnerFreeBadge,
} from '../components/MakerDownloadGateModal';
import {
  exportMarathiBiodataJpg,
  exportMarathiBiodataPdfBytes,
  exportMarathiBiodataPng,
} from '../utils/marathiBiodataCanvas';
import {
  buildDraftRecord,
  deleteDraftById,
  extractDraftTitle,
  filterDrafts,
  formatDraftTimestamp,
  loadSavedDrafts,
  makeDraftFileName,
  parseDraftFile,
  saveDraftsToStorage,
  serializeDraftFile,
  upsertDraft,
  type BiodataDraftRecord,
} from '../utils/biodataDrafts';

interface BioDataMakerPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
}

type EditorTab = 'header' | 'personal' | 'family' | 'contact';
type FieldGroupKey = 'personalFields' | 'familyFields' | 'contactFields';

const DRAFT_STORAGE_KEY = 'randivewadi_marathi_biodata_draft_v1';

function loadDraft(): MarathiBiodataData {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return createSampleMarathiBiodata('groom');
    const parsed = JSON.parse(raw) as Partial<MarathiBiodataData>;
    const sample = createSampleMarathiBiodata('groom');
    return {
      ...sample,
      ...parsed,
      personalFields:
        Array.isArray(parsed.personalFields) && parsed.personalFields.length > 0
          ? parsed.personalFields
          : sample.personalFields,
      familyFields:
        Array.isArray(parsed.familyFields) && parsed.familyFields.length > 0
          ? parsed.familyFields
          : sample.familyFields,
      contactFields:
        Array.isArray(parsed.contactFields) && parsed.contactFields.length > 0
          ? parsed.contactFields
          : sample.contactFields,
    };
  } catch {
    return createSampleMarathiBiodata('groom');
  }
}

const FAQ_ITEMS = [
  {
    qMr: 'हा मराठी विवाह बायोडाटा मेकर किती शुल्कात उपलब्ध आहे?',
    aMr: `सर्व ${BIODATA_TEMPLATES.length} डिझाईन्स बनवणे, प्रिव्ह्यू पाहणे व ड्राफ्ट सेव्ह करणे पूर्णपणे मोफत आहे. अंतिम HD A4 PDF, JPG, PNG डाउनलोड किंवा प्रिंटसाठी फक्त ₹2 शुल्क लागू आहे (मालक / Admin साठी मोफत).`,
    qEn: 'How much does downloading from Marathi Marriage Biodata Maker cost?',
    aEn: `Creating, previewing, and saving drafts across all ${BIODATA_TEMPLATES.length} designs is completely free. Downloading HD A4 PDF, JPG, PNG, or printing costs ₹2 per download (free for the owner/admin).`,
  },
  {
    qMr: 'माहिती नंतर बदलण्यासाठी (Correction) ड्राफ्टमध्ये सेव्ह कशी करायची?',
    aMr: 'एडिटरमधील "ड्राफ्ट सेव्ह करा" बटणावर क्लिक करून ग्राहकाच्या नावाने अनेक ड्राफ्ट्स ब्राउझरमध्ये सेव्ह करता येतात. तसेच "ड्राफ्ट फाईल (.json)" डाउनलोड करून ठेवल्यास पुढे कधीही किंवा दुसऱ्या कॉम्प्युटर/मोबाईलवर ती फाईल इम्पोर्ट करून संपूर्ण माहिती व फोटोसह बदल (edit) करता येतात.',
    qEn: 'How can I save a biodata draft to make corrections later?',
    aEn: 'Click "Save Draft" to store multiple customer drafts locally in this browser (searchable by name or phone). For backup or opening on another device, download an editable .json draft file and import it anytime.',
  },
  {
    qMr: 'मोबाईल किंवा कॉम्प्युटरवर मराठीत कसे टाईप करावे?',
    aMr: 'मोबाईलवर Google Gboard मराठी कीबोर्ड किंवा Voice Typing वापरून झटपट मराठीत लिहिता येते. कॉम्प्युटरवर Google Input Tools किंवा Windows Marathi Keyboard वापरू शकता. हवे असल्यास तुम्ही इंग्रजी नमुनाही निवडू शकता.',
    qEn: 'How can I type in Marathi easily?',
    aEn: 'On mobile, use Google Gboard Marathi keyboard or Marathi voice typing. On desktop, use Google Input Tools or Windows Marathi keyboard. You can also switch to the English biodata preset in one click.',
  },
  {
    qMr: 'माझी वैयक्तिक माहिती आणि फोटो सुरक्षित आहेत का?',
    aMr: 'होय, १००% सुरक्षित! तुमचा फोटो, मोबाईल नंबर आणि कौटुंबिक माहिती कोणत्याही सर्व्हरवर अपलोड होत नाही. संपूर्ण बायोडाटा व ड्राफ्ट्स थेट तुमच्याच ब्राउझरमध्ये तयार व सेव्ह होतात.',
    qEn: 'Are my personal details and photo kept private?',
    aEn: 'Yes, 100% private. Your photo, contact numbers, and family information never leave your device—everything is generated and saved locally inside your browser.',
  },
  {
    qMr: 'WhatsApp वर पाठवण्यासाठी कोणता फॉरमॅट चांगला आहे — PDF की JPG?',
    aMr: 'नातेवाईक किंवा विवाह मंडळाला WhatsApp वर पाठवण्यासाठी HD JPG (इमेज) लगेच उघडते, तर प्रिंट काढण्यासाठी किंवा औपचारिक पाठवण्यासाठी HD A4 PDF सर्वोत्तम आहे. पुन्हा एडिट करायचे असल्यास "ड्राफ्ट फाईल (.json)" सेव्ह ठेवा.',
    qEn: 'Should I download PDF or JPG for WhatsApp sharing?',
    aEn: 'HD JPG opens instantly as a crisp image on WhatsApp, while HD A4 PDF is ideal for crisp A4 printing and formal sharing. Keep the .json draft file if you want to edit details later.',
  },
];

const LIGHT_COLOR_SWATCHES = [
  { labelMr: 'मूळ रंग', labelEn: 'Default', color: null as string | null },
  { labelMr: 'मरून', labelEn: 'Maroon', color: '#7A0C2E' },
  { labelMr: 'भगवा', labelEn: 'Saffron', color: '#B44108' },
  { labelMr: 'बरगंडी', labelEn: 'Burgundy', color: '#51001B' },
  { labelMr: 'हिरवा', labelEn: 'Emerald', color: '#0F5132' },
  { labelMr: 'शाही निळा', labelEn: 'Navy', color: '#162D59' },
  { labelMr: 'लाल कुंकू', labelEn: 'Crimson', color: '#A31621' },
  { labelMr: 'जांभळा', labelEn: 'Paithani', color: '#4A1857' },
];

const DARK_COLOR_SWATCHES = [
  { labelMr: 'मूळ रंग', labelEn: 'Default', color: null as string | null },
  { labelMr: 'सुवर्ण', labelEn: 'Gold', color: '#FFE066' },
  { labelMr: 'मोती', labelEn: 'Ivory', color: '#FFF6E0' },
  { labelMr: 'रोझ गोल्ड', labelEn: 'Rose Gold', color: '#F9C6C9' },
  { labelMr: 'अंबर', labelEn: 'Amber', color: '#F6C267' },
  { labelMr: 'पिस्ता', labelEn: 'Mint', color: '#BCEAD5' },
  { labelMr: 'आकाशी', labelEn: 'Sky Gold', color: '#CBE4F9' },
];

export const BioDataMakerPage: React.FC<BioDataMakerPageProps> = ({
  lang,
  onChangeLang,
}) => {
  const isMr = lang === 'mr';
  const downloadGate = useMakerDownloadGate('biodata-maker');
  const [data, setData] = useState<MarathiBiodataData>(loadDraft);
  const [templateId, setTemplateId] = useState<string>(BIODATA_TEMPLATES[0].id);
  const [categoryFilter, setCategoryFilter] = useState<BiodataTemplateCategory>('all');
  const [customPrimary, setCustomPrimary] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<EditorTab>('personal');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [previewModalTemplate, setPreviewModalTemplate] = useState<BiodataTemplate | null>(null);
  const [showWatermarkBar, setShowWatermarkBar] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [isExporting, setIsExporting] = useState<'pdf' | 'jpg' | 'png' | null>(null);
  const [exportNotice, setExportNotice] = useState<string>('');
  const [savedDrafts, setSavedDrafts] = useState<BiodataDraftRecord[]>(loadSavedDrafts);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [showSaveDraftPanel, setShowSaveDraftPanel] = useState(false);
  const [draftNameInput, setDraftNameInput] = useState('');
  const [showDraftsModal, setShowDraftsModal] = useState(false);
  const [draftSearch, setDraftSearch] = useState('');
  const [confirmDeleteDraftId, setConfirmDeleteDraftId] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<{
    tone: 'ok' | 'warn' | 'err';
    text: string;
  } | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const draftImportInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    try {
      const toStore: MarathiBiodataData = {
        ...data,
        photoDataUrl:
          data.photoDataUrl && data.photoDataUrl.length < 350_000
            ? data.photoDataUrl
            : null,
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(toStore));
    } catch {
      // Ignore storage quota errors
    }
  }, [data]);

  const baseTemplate = useMemo(
    () => BIODATA_TEMPLATES.find((t) => t.id === templateId) || BIODATA_TEMPLATES[0],
    [templateId]
  );

  const activeTemplate: BiodataTemplate = useMemo(() => {
    if (!customPrimary) return baseTemplate;
    if (baseTemplate.isDark) {
      return {
        ...baseTemplate,
        primary: customPrimary,
        accent: customPrimary,
        labelColor: customPrimary,
      };
    }
    return {
      ...baseTemplate,
      primary: customPrimary,
      labelColor: customPrimary,
    };
  }, [baseTemplate, customPrimary]);

  const activeColorSwatches = baseTemplate.isDark ? DARK_COLOR_SWATCHES : LIGHT_COLOR_SWATCHES;

  const filteredTemplates = useMemo(
    () => filterBiodataTemplates(BIODATA_TEMPLATES, categoryFilter),
    [categoryFilter]
  );

  const activeDraftRecord = useMemo(
    () => savedDrafts.find((d) => d.id === activeDraftId) || null,
    [savedDrafts, activeDraftId]
  );

  const visibleDrafts = useMemo(
    () => filterDrafts(savedDrafts, draftSearch),
    [savedDrafts, draftSearch]
  );

  const handleSelectTemplate = (tpl: BiodataTemplate) => {
    setTemplateId(tpl.id);
    setCustomPrimary(null);
    if (tpl.defaultFontId) {
      setData((prev) => ({ ...prev, fontFamily: tpl.defaultFontId }));
    }
  };

  const openSaveDraftPanel = () => {
    const suggested = activeDraftRecord?.name || extractDraftTitle(data);
    setDraftNameInput(suggested);
    setDraftNotice(null);
    setShowSaveDraftPanel(true);
  };

  const handleSaveDraft = (mode: 'update' | 'new') => {
    const existing = mode === 'update' ? activeDraftRecord : null;
    const record = buildDraftRecord({
      id: existing ? existing.id : null,
      name: draftNameInput.trim() || extractDraftTitle(data),
      templateId,
      customPrimary,
      data,
      existingCreatedAt: existing?.createdAt,
      stripOversizedPhoto: true,
    });
    const nextList = upsertDraft(savedDrafts, record);
    const saved = saveDraftsToStorage(nextList);
    if (!saved.ok) {
      // Retry without photo in case quota is tight
      const leanRecord = buildDraftRecord({
        ...record,
        data: { ...data, photoDataUrl: null },
        existingCreatedAt: existing?.createdAt,
        stripOversizedPhoto: false,
      });
      leanRecord.photoOmittedDueToSize = Boolean(data.photoDataUrl);
      const retryList = upsertDraft(savedDrafts, leanRecord);
      const retryResult = saveDraftsToStorage(retryList);
      if (!retryResult.ok) {
        setDraftNotice({
          tone: 'err',
          text: isMr
            ? 'ब्राउझर मेमरी भरली आहे. कृपया जुने ड्राफ्ट डिलीट करा किंवा "ड्राफ्ट फाईल (.json)" डाउनलोड करा.'
            : 'Browser storage is full. Please delete old drafts or download a .json draft file.',
        });
        return;
      }
      setSavedDrafts(retryList);
      setActiveDraftId(leanRecord.id);
      setShowSaveDraftPanel(false);
      setDraftNotice({
        tone: 'warn',
        text: isMr
          ? `"${leanRecord.name}" ड्राफ्ट सेव्ह झाला (जागेमुळे फोटोशिवाय — फोटोसह बॅकअपसाठी .json फाईल डाउनलोड करा).`
          : `Saved "${leanRecord.name}" without photo due to storage limit. Download a .json file to keep the full photo.`,
      });
      return;
    }

    setSavedDrafts(nextList);
    setActiveDraftId(record.id);
    setShowSaveDraftPanel(false);
    setDraftNotice({
      tone: record.photoOmittedDueToSize ? 'warn' : 'ok',
      text: record.photoOmittedDueToSize
        ? isMr
          ? `"${record.name}" ड्राफ्ट सेव्ह झाला. फोटो मोठा असल्याने फक्त माहिती सेव्ह केली आहे — फोटोसह बॅकअपसाठी .json फाईल डाउनलोड करा.`
          : `Saved "${record.name}". Photo was too large for browser storage — use .json file for full backup.`
        : isMr
        ? `"${record.name}" ड्राफ्ट यशस्वीरित्या सेव्ह झाला! पुढे कधीही उघडून बदल करू शकता.`
        : `Draft "${record.name}" saved! Reopen it anytime from Saved Drafts.`,
    });
  };

  const handleLoadDraftRecord = (record: BiodataDraftRecord) => {
    setData(record.data);
    if (record.templateId && BIODATA_TEMPLATES.some((t) => t.id === record.templateId)) {
      setTemplateId(record.templateId);
    }
    setCustomPrimary(record.customPrimary ?? null);
    setActiveDraftId(record.id);
    setShowDraftsModal(false);
    setConfirmDeleteDraftId(null);
    setDraftNotice({
      tone: 'ok',
      text: isMr
        ? `"${record.name}" ड्राफ्ट उघडला आहे. आवश्यक बदल करून पुन्हा सेव्ह किंवा डाउनलोड करा.`
        : `Loaded draft "${record.name}". Make changes and save or export anytime.`,
    });
  };

  const handleDeleteDraft = (id: string) => {
    const nextList = deleteDraftById(savedDrafts, id);
    const result = saveDraftsToStorage(nextList);
    if (!result.ok) return;
    setSavedDrafts(nextList);
    if (activeDraftId === id) setActiveDraftId(null);
    setConfirmDeleteDraftId(null);
  };

  const triggerDownloadDraftFile = (record: BiodataDraftRecord) => {
    const json = serializeDraftFile(record);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = makeDraftFileName(record.name);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    setDraftNotice({
      tone: 'ok',
      text: isMr
        ? `"${record.name}" ची एडिटेबल ड्राफ्ट फाईल (.json) फोटोसह डाउनलोड झाली!`
        : `Editable .json draft file downloaded for "${record.name}" (includes full photo)!`,
    });
  };

  const handleExportCurrentDraftFile = () => {
    const currentRecord = buildDraftRecord({
      id: activeDraftRecord?.id || null,
      name: draftNameInput.trim() || activeDraftRecord?.name || extractDraftTitle(data),
      templateId,
      customPrimary,
      data,
      existingCreatedAt: activeDraftRecord?.createdAt,
      stripOversizedPhoto: false,
    });
    triggerDownloadDraftFile(currentRecord);
  };

  const handleImportDraftFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const imported = parseDraftFile(text);
      if (!imported) {
        setDraftNotice({
          tone: 'err',
          text: isMr
            ? 'अवैध ड्राफ्ट फाईल. कृपया या टूलमधून डाउनलोड केलेली .json फाईल निवडा.'
            : 'Invalid draft file. Please choose a .json file exported from this tool.',
        });
        return;
      }
      const nextList = upsertDraft(
        savedDrafts,
        buildDraftRecord({
          ...imported,
          templateId: imported.templateId || templateId,
          stripOversizedPhoto: true,
        })
      );
      saveDraftsToStorage(nextList);
      setSavedDrafts(nextList);
      handleLoadDraftRecord(imported);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const completeness = useMemo(() => calculateBiodataCompleteness(data), [data]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setExportNotice(
        isMr ? 'कृपया वैध JPG किंवा PNG फोटो निवडा.' : 'Please select a valid JPG or PNG image.'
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

  const updateField = (group: FieldGroupKey, id: string, patch: Partial<BiodataField>) => {
    setData((prev) => ({
      ...prev,
      [group]: prev[group].map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const addField = (group: FieldGroupKey, presetLabel?: string) => {
    const newField: BiodataField = {
      id: `${group}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      label: presetLabel || (isMr ? 'नवीन तपशील' : 'Custom Field'),
      value: '',
      enabled: true,
    };
    setData((prev) => ({
      ...prev,
      [group]: [...prev[group], newField],
    }));
  };

  const removeField = (group: FieldGroupKey, id: string) => {
    setData((prev) => ({
      ...prev,
      [group]: prev[group].filter((f) => f.id !== id),
    }));
  };

  const moveField = (group: FieldGroupKey, index: number, dir: -1 | 1) => {
    setData((prev) => {
      const list = [...prev[group]];
      const target = index + dir;
      if (target < 0 || target >= list.length) return prev;
      const [item] = list.splice(index, 1);
      list.splice(target, 0, item);
      return { ...prev, [group]: list };
    });
  };

  const getFileBaseName = () => {
    const firstField = data.personalFields.find((f) => f.enabled && f.value.trim());
    const raw = (firstField?.value || 'Marathi_Marriage_Biodata')
      .replace(/[^\u0900-\u097Fa-zA-Z0-9\s_-]/g, '')
      .trim()
      .replace(/\s+/g, '_')
      .slice(0, 42);
    return raw || 'Marathi_Marriage_Biodata';
  };

  const runPdfExport = async () => {
    setIsExporting('pdf');
    setExportNotice('');
    try {
      const pdfBytes = await exportMarathiBiodataPdfBytes(data, activeTemplate);
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${getFileBaseName()}_A4.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      setExportNotice(
        isMr
          ? 'HD A4 PDF (वॉटरमार्कशिवाय) यशस्वीरित्या डाउनलोड झाली!'
          : 'HD A4 PDF downloaded successfully!'
      );
    } catch {
      setExportNotice(
        isMr
          ? 'PDF तयार करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.'
          : 'Could not generate PDF. Please try again.'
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
      const dataUrl = await exportMarathiBiodataJpg(data, activeTemplate);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${getFileBaseName()}_A4.jpg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNotice(
        isMr
          ? 'HD JPG इमेज (WhatsApp साठी योग्य) यशस्वीरित्या डाउनलोड झाली!'
          : 'HD JPG image downloaded (ready for WhatsApp)!'
      );
    } catch {
      setExportNotice(
        isMr
          ? 'JPG तयार करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.'
          : 'Could not generate JPG. Please try again.'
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
      const dataUrl = await exportMarathiBiodataPng(data, activeTemplate);
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${getFileBaseName()}_A4.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setExportNotice(
        isMr ? 'उच्च-गुणवत्तेची PNG इमेज यशस्वीरित्या डाउनलोड झाली!' : 'High-resolution PNG downloaded!'
      );
    } catch {
      setExportNotice(
        isMr
          ? 'PNG तयार करताना अडचण आली. कृपया पुन्हा प्रयत्न करा.'
          : 'Could not generate PNG. Please try again.'
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleDownloadPng = () => {
    void downloadGate.requestDownload('png', runPngExport);
  };

  const handlePrintBiodata = () => {
    void downloadGate.requestDownload('print', () => {
      window.print();
    });
  };

  const handleApplyPreset = (preset: 'groom' | 'bride' | 'english' | 'blank') => {
    setData((prev) => {
      const next =
        preset === 'blank' ? createBlankMarathiBiodata() : createSampleMarathiBiodata(preset);
      return {
        ...next,
        photoDataUrl: preset === 'blank' ? null : prev.photoDataUrl,
        fontFamily: prev.fontFamily || 'noto-sans',
        watermarkStyle: prev.watermarkStyle,
        watermarkOpacity: prev.watermarkOpacity,
      };
    });
    if (preset === 'blank') {
      setActiveDraftId(null);
    }
    setExportNotice('');
    setDraftNotice(null);
  };

  const renderFieldEditorGroup = (
    group: FieldGroupKey,
    headingValue: string,
    onHeadingChange: (v: string) => void,
    sectionEnabled: boolean,
    onToggleSection: () => void,
    fields: BiodataField[]
  ) => {
    const existingLabels = new Set(fields.map((f) => f.label.trim().toLowerCase()));
    const suggestions = QUICK_FIELD_SUGGESTIONS[group].filter(
      (label) => !existingLabels.has(label.trim().toLowerCase())
    );

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[11px] font-bold text-slate-500 mb-1">
              {isMr ? 'विभागाचे शीर्षक (हवे तसे बदला)' : 'Section Heading'}
            </label>
            <input
              type="text"
              value={headingValue}
              onChange={(e) => onHeadingChange(e.target.value)}
              className="w-full px-3 py-2 text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25 focus:border-[#7A0C2E]"
            />
          </div>

          <button
            type="button"
            onClick={onToggleSection}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              sectionEnabled
                ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
            }`}
          >
            {sectionEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>
              {sectionEnabled
                ? isMr
                  ? 'विभाग चालू'
                  : 'Visible'
                : isMr
                ? 'विभाग लपवलेला'
                : 'Hidden'}
            </span>
          </button>
        </div>

        <div className="space-y-2">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className={`rounded-xl p-2.5 border transition-colors ${
                field.enabled
                  ? 'bg-slate-50/70 border-slate-200 hover:border-slate-300'
                  : 'bg-slate-100/60 border-slate-200/70 opacity-60'
              }`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(group, field.id, { label: e.target.value })}
                    placeholder={isMr ? 'तपशीलाचे नाव' : 'Field Label'}
                    aria-label={isMr ? 'तपशीलाचे नाव' : 'Field Label'}
                    className="w-full px-2.5 py-1.5 text-xs font-bold text-[#7A0C2E] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/20"
                  />
                </div>

                <div className="sm:col-span-5">
                  <input
                    type="text"
                    value={field.value}
                    onChange={(e) => updateField(group, field.id, { value: e.target.value })}
                    placeholder={
                      isMr
                        ? `${field.label || 'माहिती'} लिहा...`
                        : `Enter ${field.label || 'detail'}...`
                    }
                    aria-label={field.label || 'Value'}
                    className="w-full px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25 focus:border-[#7A0C2E]"
                  />
                </div>

                <div className="sm:col-span-3 flex items-center justify-end gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveField(group, index, -1)}
                    disabled={index === 0}
                    title={isMr ? 'वर घ्या' : 'Move up'}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(group, index, 1)}
                    disabled={index === fields.length - 1}
                    title={isMr ? 'खाली घ्या' : 'Move down'}
                    className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField(group, field.id, { enabled: !field.enabled })}
                    title={field.enabled ? (isMr ? 'लपवा' : 'Hide') : isMr ? 'दाखवा' : 'Show'}
                    className="p-1.5 rounded-lg text-[#7A0C2E] hover:bg-rose-50 cursor-pointer"
                  >
                    {field.enabled ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(group, field.id)}
                    title={isMr ? 'काढून टाका' : 'Delete'}
                    className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Add Custom Field + One-Click Quick Suggestions */}
        <div className="pt-2 space-y-2.5">
          <button
            type="button"
            onClick={() => addField(group)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#7A0C2E] bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isMr ? 'नवीन ओळ (Custom Field) जोडा' : 'Add Custom Field'}</span>
          </button>

          {suggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-500 mr-1">
                {isMr ? 'झटपट जोडा:' : 'Quick add:'}
              </span>
              {suggestions.map((label) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => addField(group, label)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-[#7A0C2E]" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const editorTabs: { id: EditorTab; labelMr: string; labelEn: string; icon: React.ReactNode }[] = [
    { id: 'header', labelMr: 'फोटो व शीर्षक', labelEn: 'Photo & Header', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'personal', labelMr: 'वैयक्तिक', labelEn: 'Personal', icon: <User className="w-4 h-4" /> },
    { id: 'family', labelMr: 'कौटुंबिक', labelEn: 'Family', icon: <Users className="w-4 h-4" /> },
    { id: 'contact', labelMr: 'संपर्क व अपेक्षा', labelEn: 'Contact', icon: <Phone className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
        <div className="max-w-[1340px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Back + Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold text-slate-700 hover:text-[#7A0C2E] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{isMr ? 'सेवा केंद्र' : 'Home'}</span>
            </Link>

            <div className="h-5 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#7A0C2E] text-amber-100 flex items-center justify-center shrink-0">
                <FileHeart className="w-4 h-4" />
              </div>
              <span className="font-display text-sm sm:text-base font-extrabold tracking-tight text-slate-900 truncate">
                {isMr ? 'मराठी विवाह बायोडाटा मेकर' : 'Marathi Marriage Biodata Maker'}
              </span>
            </div>
          </div>

          {/* Center: Minimal Anchor Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="#templates" className="hover:text-[#7A0C2E] transition-colors">
              {isMr ? `टेम्पलेट्स (${BIODATA_TEMPLATES.length})` : `Templates (${BIODATA_TEMPLATES.length})`}
            </a>
            <a href="#editor" className="hover:text-[#7A0C2E] transition-colors">
              {isMr ? 'माहिती भरा' : 'Create Biodata'}
            </a>
            <a href="#how-it-works" className="hover:text-[#7A0C2E] transition-colors">
              {isMr ? 'कसे बनवावे' : 'How It Works'}
            </a>
            <a href="#faq" className="hover:text-[#7A0C2E] transition-colors">
              {isMr ? 'प्रश्नोत्तरे' : 'FAQ'}
            </a>
          </nav>

          {/* Right: Language + Single Primary CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="hidden sm:inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => onChangeLang('mr')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                  isMr ? 'bg-[#7A0C2E] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                मराठी
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer transition-colors ${
                  !isMr ? 'bg-[#7A0C2E] text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExporting !== null}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs sm:text-sm font-bold shadow-sm transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <FileDown className="w-4 h-4 text-amber-200" />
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

      <main className="flex-1 max-w-[1340px] w-full mx-auto px-4 sm:px-6 py-6 md:py-8 space-y-8">
        {/* Hero Header + Quick Sample Selector + Job Resume Cross-Link */}
        <section className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-bold tracking-wide text-[#7A0C2E] uppercase">
                  {isMr
                    ? 'डिझाईन व प्रिव्ह्यू मोफत · HD डाउनलोड फक्त ₹2 · वॉटरमार्क नाही'
                    : 'Free Design & Preview · ₹2 HD Download · Zero Watermarks'}
                </p>
                <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
                {isMr
                  ? 'मराठी विवाह बायोडाटा मेकर — ५ मिनिटांत सुंदर परिचय पत्र बनवा'
                  : 'Marathi Marriage Biodata Maker — Ready in 5 Minutes'}
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                {isMr
                  ? `८ HD आकर्षक डिझाईन्स आणि १६ पारंपारिक व आधुनिक फ्रेम्स (एकूण ${BIODATA_TEMPLATES.length} टेम्पलेट्स). माहिती ड्राफ्टमध्ये सेव्ह करून पुढे कधीही बदल करा आणि फक्त ₹2 मध्ये HD A4 PDF, JPG किंवा PNG डाउनलोड करा.`
                  : `Choose from 8 HD illustrated designs and 16 classic frames (${BIODATA_TEMPLATES.length} templates). Save drafts to edit later, add a photo, and export print-ready A4 PDF, JPG, or PNG for ₹2.`}
              </p>

              {/* Quick Sample Presets */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-bold text-slate-500 mr-1">
                  {isMr ? 'झटपट नमुना:' : 'Start with:'}
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('groom')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-50 text-[#7A0C2E] hover:bg-rose-100 border border-rose-200 cursor-pointer transition-colors"
                >
                  {isMr ? 'वर नमुना (Groom)' : 'Groom Sample (MR)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('bride')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 hover:bg-amber-100 border border-amber-200 cursor-pointer transition-colors"
                >
                  {isMr ? 'वधू नमुना (Bride)' : 'Bride Sample (MR)'}
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('english')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-200 cursor-pointer transition-colors"
                >
                  English Sample
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('blank')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-slate-600 hover:bg-slate-50 border border-slate-200 cursor-pointer transition-colors"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>{isMr ? 'रिकामे करा' : 'Blank Form'}</span>
                </button>
              </div>
            </div>

            {/* Right: Completeness & Separate Job Resume Link */}
            <div className="w-full lg:w-80 shrink-0 space-y-3">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-slate-700">
                    {isMr ? 'बायोडाटा पूर्णता' : 'Biodata Progress'}
                  </span>
                  <span className="font-mono text-[#7A0C2E]">
                    {completeness.percent}% ({completeness.filled}/{completeness.total})
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-[#7A0C2E]"
                    style={{ width: `${completeness.percent}%` }}
                  />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>
                    {isMr
                      ? '१००% खाजगी — माहिती तुमच्याच ब्राउझरमध्ये राहते'
                      : '100% Private — Processed locally in your browser'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <Link
                  to="/wedding-invitation"
                  className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold transition-colors"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Sparkles className="w-4 h-4 text-amber-200 shrink-0" />
                    <span className="truncate">
                      {isMr
                        ? 'लग्नपत्रिका बनवायची? लग्नपत्रिका मेकर उघडा'
                        : 'Need a Wedding Card? Open Card Maker'}
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>

                <Link
                  to="/job-resume-maker"
                  className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Briefcase className="w-4 h-4 text-sky-300 shrink-0" />
                    <span className="truncate">
                      {isMr
                        ? 'नोकरीसाठी रेझ्युमे हवा? रेझ्युमे मेकर उघडा'
                        : 'Need a Job CV? Open Job Resume Maker'}
                    </span>
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 1: Curated Marathi Biodata Templates Gallery */}
        <section
          id="templates"
          aria-label={
            isMr
              ? `${BIODATA_TEMPLATES.length} मराठी बायोडाटा टेम्पलेट्स`
              : `${BIODATA_TEMPLATES.length} Marathi Biodata Templates`
          }
          className="no-print bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-5"
        >
          <div className="flex flex-col gap-3">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {isMr
                  ? `१. आवडते मराठी बायोडाटा टेम्पलेट निवडा (${BIODATA_TEMPLATES.length} मोफत डिझाईन्स)`
                  : `1. Choose a Free Marriage Biodata Template (${BIODATA_TEMPLATES.length} Designs)`}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {isMr
                  ? '८ निवडक HD डिझाईन्स आणि १६ पारंपारिक फ्रेम्स. निवडताच खालील लाईव्ह A4 प्रिव्ह्यू लगेच बदलेल.'
                  : 'Includes 8 curated HD designs and 16 classic frames. Click any card to preview live.'}
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {BIODATA_TEMPLATE_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                const count = filterBiodataTemplates(BIODATA_TEMPLATES, cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#7A0C2E] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {isMr ? cat.labelMr : cat.labelEn} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Template Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3.5">
            {filteredTemplates.map((tpl) => {
              const isSelected = tpl.id === templateId;
              const illustrated = isIllustratedTemplate(tpl);
              const bgImage = illustrated ? resolveBiodataArtwork(tpl.artworkKey) : undefined;
              return (
                <div
                  key={tpl.id}
                  onClick={() => handleSelectTemplate(tpl)}
                  data-template-id={tpl.id}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectTemplate(tpl);
                    }
                  }}
                  className={`group relative text-left rounded-xl p-2.5 border transition-all cursor-pointer flex flex-col gap-2 ${
                    isSelected
                      ? 'bg-rose-50/40 border-[#7A0C2E] ring-2 ring-[#7A0C2E]/25 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-400 hover:shadow-xs'
                  }`}
                >
                  {illustrated && bgImage ? (
                    <div
                      className="relative w-full aspect-[3/4] rounded-lg overflow-hidden border border-black/10"
                      style={{ backgroundColor: tpl.paperBg }}
                    >
                      <img
                        src={bgImage}
                        alt={isMr ? tpl.nameMr : tpl.nameEn}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none"
                        style={{
                          background: tpl.isDark
                            ? 'linear-gradient(to top, rgba(16,8,10,0.82) 0%, rgba(16,8,10,0.28) 60%, transparent 100%)'
                            : 'linear-gradient(to top, rgba(255,250,242,0.88) 0%, rgba(255,250,242,0.34) 58%, transparent 100%)',
                        }}
                      />
                      <div className="absolute inset-x-2 bottom-2 z-10 text-center pointer-events-none">
                        <span
                          className="block text-[9px] font-bold leading-tight drop-shadow-sm"
                          style={{ color: tpl.isDark ? '#FFE08A' : tpl.primary }}
                        >
                          || श्री गणेशाय नमः ||
                        </span>
                        <span
                          className="block text-[11px] font-extrabold leading-tight mt-0.5 truncate"
                          style={{ color: tpl.isDark ? '#FFFFFF' : tpl.textColor }}
                        >
                          {isMr ? tpl.nameMr : tpl.nameEn}
                        </span>
                      </div>

                      {isSelected && (
                        <span className="absolute top-2 left-2 z-20 w-5 h-5 rounded-full bg-[#7A0C2E] text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewModalTemplate(tpl);
                        }}
                        title={isMr ? 'मोठे प्रिव्ह्यू पहा' : 'Full Preview'}
                        aria-label={isMr ? `${tpl.nameMr} मोठे प्रिव्ह्यू` : `Preview ${tpl.nameEn}`}
                        className="absolute top-2 right-2 z-20 p-1.5 rounded-lg bg-white/92 hover:bg-white text-slate-700 hover:text-[#7A0C2E] border border-slate-200 shadow-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <div
                      className="relative w-full aspect-[3/4] rounded-lg overflow-hidden flex flex-col items-center justify-between p-3"
                      style={{ backgroundColor: tpl.paperBg }}
                    >
                      <div
                        className="absolute inset-1.5 rounded-xs pointer-events-none"
                        style={{ border: `2.5px solid ${tpl.primary}` }}
                      />
                      <div
                        className="absolute inset-2.5 rounded-xs pointer-events-none"
                        style={{
                          border: `1px ${tpl.borderStyle === 'paithani-dots' ? 'dotted' : 'solid'} ${tpl.accent}`,
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center pt-2"
                      >
                        <MandalaWatermarkSvg
                          styleId={tpl.defaultWatermark}
                          primary={tpl.primary}
                          accent={tpl.accent}
                          opacity={0.22}
                          className="w-20 h-20"
                        />
                      </div>
                      <div className="relative z-10 text-center pt-3">
                        <span
                          className="block text-[9px] font-bold leading-none"
                          style={{ color: tpl.primary }}
                        >
                          || श्री गणेशाय नमः ||
                        </span>
                        <span
                          className="block text-[11px] font-extrabold mt-1"
                          style={{ color: tpl.accent }}
                        >
                          विवाह बायोडाटा
                        </span>
                      </div>

                      <div className="relative z-10 w-[82%] space-y-1.5 pb-3">
                        <div
                          className="h-2.5 rounded-xs w-full"
                          style={{
                            backgroundColor:
                              tpl.headerStyle === 'filled-band' ? tpl.primary : tpl.sectionBg,
                            border: `1px solid ${tpl.accent}`,
                          }}
                        />
                        <div className="h-1.5 rounded-full w-4/5 bg-black/15" />
                        <div className="h-1.5 rounded-full w-3/5 bg-black/10" />
                      </div>

                      {isSelected && (
                        <span className="absolute top-2 left-2 z-20 w-5 h-5 rounded-full bg-[#7A0C2E] text-white flex items-center justify-center shadow">
                          <Check className="w-3 h-3" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewModalTemplate(tpl);
                        }}
                        title={isMr ? 'मोठे प्रिव्ह्यू पहा' : 'Full Preview'}
                        aria-label={isMr ? `${tpl.nameMr} मोठे प्रिव्ह्यू` : `Preview ${tpl.nameEn}`}
                        className="absolute top-2 right-2 z-20 p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-700 hover:text-[#7A0C2E] border border-slate-200 shadow-xs opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  <div className="min-w-0 px-0.5 flex items-baseline justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 truncate">
                        {isMr ? tpl.nameMr : tpl.nameEn}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{tpl.subtitleMr}</p>
                    </div>
                    {illustrated && (
                      <span className="text-[10px] font-bold text-[#7A0C2E] shrink-0">HD</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Style Controls Strip: Accent Color, Marathi Font, and Mandala Watermark Toggle */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
            {/* Accent Color Swatches (automatically switched for dark velvet themes) */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 mr-1">
                <Palette className="w-3.5 h-3.5 text-[#7A0C2E]" />
                <span>{isMr ? 'रंग:' : 'Color:'}</span>
              </span>
              {activeColorSwatches.map((sw) => {
                const isSelected = customPrimary === sw.color;
                return (
                  <button
                    key={sw.labelEn}
                    type="button"
                    onClick={() => setCustomPrimary(sw.color)}
                    title={isMr ? sw.labelMr : sw.labelEn}
                    className={`h-7 px-2 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'border-slate-900 ring-2 ring-[#7A0C2E]/25 bg-white text-slate-900'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-white'
                    }`}
                  >
                    {sw.color ? (
                      <span
                        className="w-3.5 h-3.5 rounded-full inline-block border border-black/15"
                        style={{ backgroundColor: sw.color }}
                      />
                    ) : (
                      <span>{isMr ? sw.labelMr : sw.labelEn}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Marathi Font Selector */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 mr-1">
                <Type className="w-3.5 h-3.5 text-[#7A0C2E]" />
                <span>{isMr ? 'फॉन्ट:' : 'Font:'}</span>
              </span>
              {BIODATA_FONTS.map((f) => {
                const active = (data.fontFamily || 'noto-sans') === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() =>
                      setData((prev) => ({ ...prev, fontFamily: f.id as BiodataFontId }))
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {isMr ? f.labelMr.split(' ')[0] : f.labelEn.split(' ')[0]}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowWatermarkBar((v) => !v)}
                className={`ml-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  showWatermarkBar
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{isMr ? 'मंडला डिझाईन' : 'Mandala'}</span>
              </button>
            </div>
          </div>

          {/* Collapsible Mandala Watermark Customization */}
          {showWatermarkBar && (
            <div className="pt-4 border-t border-slate-200 space-y-3 bg-slate-50/70 -mx-5 sm:-mx-6 px-5 sm:px-6 pb-2 rounded-b-2xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-extrabold text-slate-800">
                  {isMr ? 'पार्श्वभूमी मंडला नक्षी निवडा' : 'Background Mandala Design'}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500">
                    {isMr ? 'पारदर्शकता:' : 'Opacity:'}
                  </span>
                  {[
                    { labelMr: 'हलका', labelEn: 'Light', value: 0.06 },
                    { labelMr: 'मध्यम', labelEn: 'Medium', value: 0.1 },
                    { labelMr: 'ठळक', labelEn: 'Bold', value: 0.16 },
                  ].map((op) => {
                    const active = Math.abs((data.watermarkOpacity ?? 0.1) - op.value) < 0.015;
                    return (
                      <button
                        key={op.labelEn}
                        type="button"
                        onClick={() =>
                          setData((prev) => ({ ...prev, watermarkOpacity: op.value }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                          active
                            ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {isMr ? op.labelMr : op.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-10 gap-2">
                <button
                  type="button"
                  onClick={() => setData((prev) => ({ ...prev, watermarkStyle: 'auto' }))}
                  className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border text-center cursor-pointer ${
                    data.watermarkStyle === 'auto'
                      ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                      : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <MandalaWatermarkSvg
                    styleId={activeTemplate.defaultWatermark}
                    primary={data.watermarkStyle === 'auto' ? '#FFFDF7' : activeTemplate.primary}
                    accent={data.watermarkStyle === 'auto' ? '#FDE68A' : activeTemplate.accent}
                    opacity={0.9}
                    className="w-7 h-7"
                  />
                  <span className="text-[10px] font-bold leading-tight">
                    {isMr ? 'टेम्पलेटनुसार' : 'Auto'}
                  </span>
                </button>

                {MANDALA_WATERMARKS.map((wm) => {
                  const isSelected = data.watermarkStyle === wm.id;
                  const resolvedCurrent = resolveWatermarkId(data, activeTemplate);
                  const isAutoMatched =
                    data.watermarkStyle === 'auto' && resolvedCurrent === wm.id;
                  return (
                    <button
                      key={wm.id}
                      type="button"
                      onClick={() =>
                        setData((prev) => ({
                          ...prev,
                          watermarkStyle: wm.id as MandalaWatermarkId,
                        }))
                      }
                      className={`flex flex-col items-center justify-center gap-1 p-2 rounded-xl border text-center cursor-pointer ${
                        isSelected
                          ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                          : isAutoMatched
                          ? 'bg-rose-50 text-[#7A0C2E] border-rose-300'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {wm.id === 'none' ? (
                        <div className="w-7 h-7 rounded-full border border-dashed border-current flex items-center justify-center opacity-70">
                          <EyeOff className="w-3.5 h-3.5" />
                        </div>
                      ) : (
                        <MandalaWatermarkSvg
                          styleId={wm.id}
                          primary={isSelected ? '#FFFDF7' : activeTemplate.primary}
                          accent={isSelected ? '#FDE68A' : activeTemplate.accent}
                          opacity={0.9}
                          className="w-7 h-7"
                        />
                      )}
                      <span className="text-[10px] font-bold leading-tight">{wm.labelMr}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Mobile Edit / Preview Switcher */}
        <div className="lg:hidden no-print sticky top-16 z-30 bg-[#F8FAFC]/95 backdrop-blur py-2">
          <div className="grid grid-cols-2 gap-2 p-1 bg-white border border-slate-200 rounded-xl shadow-xs">
            <button
              type="button"
              onClick={() => setMobilePane('edit')}
              className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                mobilePane === 'edit' ? 'bg-[#7A0C2E] text-white' : 'text-slate-600'
              }`}
            >
              {isMr ? 'माहिती भरा (Editor)' : 'Fill Details'}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`py-2 rounded-lg text-xs font-extrabold cursor-pointer transition-colors ${
                mobilePane === 'preview' ? 'bg-[#7A0C2E] text-white' : 'text-slate-600'
              }`}
            >
              {isMr ? 'लाईव्ह प्रिव्ह्यू व डाउनलोड' : 'Live Preview & Download'}
            </button>
          </div>
        </div>

        {/* SECTION 2: 2-Column Live Workspace (Editor + Sticky A4 Preview) */}
        <section id="editor" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Structured Biodata Editor */}
          <div
            className={`no-print lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5 ${
              mobilePane === 'preview' ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="space-y-3 pb-3 border-b border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    {isMr ? '२. बायोडाटा माहिती भरा' : '2. Fill Biodata Details'}
                  </h2>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {activeDraftRecord
                      ? isMr
                        ? `सक्रिय ड्राफ्ट: ${activeDraftRecord.name} · ${formatDraftTimestamp(activeDraftRecord.updatedAt, true)}`
                        : `Active draft: ${activeDraftRecord.name} · ${formatDraftTimestamp(activeDraftRecord.updatedAt, false)}`
                      : isMr
                      ? 'सध्याची माहिती ब्राउझरमध्ये आपोआप सेव्ह होते'
                      : 'Current form auto-saves locally'}
                  </p>
                </div>

                {/* Draft Save & Open Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={openSaveDraftPanel}
                    data-testid="save-draft-btn"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-amber-200" />
                    <span>{isMr ? 'ड्राफ्ट सेव्ह करा' : 'Save Draft'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftSearch('');
                      setConfirmDeleteDraftId(null);
                      setShowDraftsModal(true);
                    }}
                    data-testid="open-drafts-btn"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5 text-[#7A0C2E]" />
                    <span>
                      {isMr
                        ? `सेव्ह ड्राफ्ट्स (${savedDrafts.length})`
                        : `Drafts (${savedDrafts.length})`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Hidden Import Draft File Input */}
              <input
                ref={draftImportInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportDraftFile}
                className="hidden"
              />

              {/* Inline Save Draft Panel (no window.prompt) */}
              {showSaveDraftPanel && (
                <div
                  data-testid="save-draft-panel"
                  className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      {isMr
                        ? 'ड्राफ्टचे नाव द्या (पुढे सहज शोधण्यासाठी)'
                        : 'Name this draft (to reopen & edit later)'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSaveDraftPanel(false)}
                      className="p-1 rounded-md text-slate-500 hover:bg-amber-100 cursor-pointer"
                      aria-label="Close save draft panel"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={draftNameInput}
                    onChange={(e) => setDraftNameInput(e.target.value)}
                    placeholder={isMr ? 'उदा. रोहन राजेंद्र पाटील' : 'e.g. Rohan Patil'}
                    data-testid="draft-name-input"
                    className="w-full px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {activeDraftRecord ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSaveDraft('update')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isMr ? 'हा ड्राफ्ट अपडेट करा' : 'Update Draft'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveDraft('new')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isMr ? 'नवीन ड्राफ्ट म्हणून सेव्ह' : 'Save as New'}</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSaveDraft('new')}
                        data-testid="confirm-save-draft-btn"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isMr ? 'ब्राउझरमध्ये सेव्ह करा' : 'Save in Browser'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleExportCurrentDraftFile}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      <FileJson className="w-3.5 h-3.5" />
                      <span>{isMr ? 'बॅकअप फाईल (.json)' : 'Backup (.json)'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Draft Status Notice */}
              {draftNotice && (
                <div
                  data-testid="draft-notice"
                  className={`flex items-start justify-between gap-2 rounded-xl px-3 py-2 text-xs font-bold border ${
                    draftNotice.tone === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : draftNotice.tone === 'warn'
                      ? 'bg-amber-50 text-amber-900 border-amber-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  <span>{draftNotice.text}</span>
                  <button
                    type="button"
                    onClick={() => setDraftNotice(null)}
                    className="p-0.5 rounded hover:bg-black/5 cursor-pointer shrink-0"
                    aria-label="Dismiss notice"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* 4 Section Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-xl">
              {editorTabs.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#7A0C2E] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.icon}
                    <span>{isMr ? tab.labelMr : tab.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: Photo, Deity Emblem, Mantra, Title & Typography */}
            {activeTab === 'header' && (
              <div className="space-y-5">
                {/* Profile Photo Upload + Shape + Zoom/Position */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {isMr ? 'उमेदवाराचा फोटो (Profile Photo)' : 'Candidate Photo'}
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setData((prev) => ({ ...prev, showPhoto: !prev.showPhoto }))
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                        data.showPhoto
                          ? 'bg-[#7A0C2E] text-white'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {data.showPhoto
                        ? isMr
                          ? 'फोटो दाखवा: चालू'
                          : 'Photo: On'
                        : isMr
                        ? 'फोटो लपवा: बंद'
                        : 'Photo: Off'}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="w-24 h-28 rounded-xl overflow-hidden border-2 border-slate-300 bg-white flex items-center justify-center shrink-0">
                      {data.photoDataUrl ? (
                        <img
                          src={data.photoDataUrl}
                          alt={isMr ? 'अपलोड केलेला फोटो' : 'Uploaded photo'}
                          className="w-full h-full object-cover"
                          style={{
                            objectPosition: `50% ${data.photoOffsetY ?? 20}%`,
                            transform: `scale(${data.photoZoom ?? 1})`,
                            transformOrigin: `50% ${data.photoOffsetY ?? 20}%`,
                          }}
                        />
                      ) : (
                        <User className="w-8 h-8 text-slate-400" />
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-3">
                      <input
                        ref={photoInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {data.photoDataUrl
                              ? isMr
                                ? 'फोटो बदला'
                                : 'Change Photo'
                              : isMr
                              ? 'फोटो अपलोड करा'
                              : 'Upload Photo'}
                          </span>
                        </button>
                        {data.photoDataUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setData((prev) => ({ ...prev, photoDataUrl: null }))
                            }
                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
                          >
                            {isMr ? 'फोटो काढा' : 'Remove'}
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-500">
                          {isMr ? 'आकार:' : 'Frame:'}
                        </span>
                        {(
                          [
                            { id: 'rectangle', labelMr: 'चौकोनी', labelEn: 'Square' },
                            { id: 'rounded', labelMr: 'गोल कडा', labelEn: 'Rounded' },
                            { id: 'oval', labelMr: 'अंडाकृती', labelEn: 'Oval' },
                            { id: 'circle', labelMr: 'वर्तुळ', labelEn: 'Circle' },
                          ] as { id: PhotoShape; labelMr: string; labelEn: string }[]
                        ).map((sh) => (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() =>
                              setData((prev) => ({ ...prev, photoShape: sh.id }))
                            }
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer border ${
                              data.photoShape === sh.id
                                ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                            }`}
                          >
                            {isMr ? sh.labelMr : sh.labelEn}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Photo Zoom & Framing Position Controls */}
                  {data.photoDataUrl && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                      <label className="block space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                          <span>{isMr ? 'फोटो झूम (Zoom)' : 'Photo Zoom'}</span>
                          <span className="font-mono">{(data.photoZoom ?? 1).toFixed(2)}x</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={1.6}
                          step={0.05}
                          value={data.photoZoom ?? 1}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              photoZoom: parseFloat(e.target.value),
                            }))
                          }
                          className="w-full accent-[#7A0C2E]"
                        />
                      </label>

                      <label className="block space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                          <span>{isMr ? 'चेहरा वर-खाली समायोजन' : 'Vertical Crop Focus'}</span>
                          <span className="font-mono">{data.photoOffsetY ?? 20}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={data.photoOffsetY ?? 20}
                          onChange={(e) =>
                            setData((prev) => ({
                              ...prev,
                              photoOffsetY: parseInt(e.target.value, 10),
                            }))
                          }
                          className="w-full accent-[#7A0C2E]"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {/* Deity / Community Symbol Selector */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-4 space-y-3">
                  <label className="block text-sm font-extrabold text-slate-900">
                    {isMr ? 'शुभ प्रतीक व मंगल वचन' : 'Religious / Auspicious Emblem & Header'}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DEITY_OPTIONS.map((opt) => {
                      const active = data.deityIcon === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setData((prev) => ({
                              ...prev,
                              deityIcon: opt.id,
                              deityText: opt.defaultMantra,
                            }))
                          }
                          className={`px-2.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {isMr ? opt.labelMr : opt.labelEn}
                        </button>
                      );
                    })}
                  </div>

                  {/* Deity Mantra Text + Presets */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold text-slate-600">
                      {isMr ? 'मंगल वचन / देवतेचे नाव' : 'Auspicious Header Line'}
                    </label>
                    <input
                      type="text"
                      value={data.deityText}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, deityText: e.target.value }))
                      }
                      placeholder="|| श्री गणेशाय नमः ||"
                      className="w-full px-3 py-2 text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {MANTRA_PRESETS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setData((prev) => ({ ...prev, deityText: m }))}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-[#7A0C2E] border border-slate-200 hover:bg-rose-50 cursor-pointer"
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Document Title */}
                  <div className="space-y-2 pt-1">
                    <label className="block text-xs font-bold text-slate-600">
                      {isMr ? 'मुख्य शीर्षक (Title)' : 'Document Title'}
                    </label>
                    <input
                      type="text"
                      value={data.docTitle}
                      onChange={(e) =>
                        setData((prev) => ({ ...prev, docTitle: e.target.value }))
                      }
                      placeholder="विवाह बायोडाटा"
                      className="w-full px-3 py-2 text-sm font-bold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {TITLE_PRESETS.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setData((prev) => ({ ...prev, docTitle: t }))}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-100 cursor-pointer"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Font Size & Optional Footer Note */}
                <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      {isMr ? 'अक्षरांचा आकार (Font Size)' : 'Text Size'}
                    </span>
                    <div className="inline-flex gap-1.5">
                      {(
                        [
                          { id: 'compact', labelMr: 'लहान', labelEn: 'Compact' },
                          { id: 'standard', labelMr: 'मध्यम', labelEn: 'Standard' },
                          { id: 'large', labelMr: 'मोठा', labelEn: 'Large' },
                        ] as { id: FontSizeScale; labelMr: string; labelEn: string }[]
                      ).map((fs) => (
                        <button
                          key={fs.id}
                          type="button"
                          onClick={() =>
                            setData((prev) => ({ ...prev, fontSize: fs.id }))
                          }
                          className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                            data.fontSize === fs.id
                              ? 'bg-[#7A0C2E] text-white border-[#7A0C2E]'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {isMr ? fs.labelMr : fs.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">
                        {isMr ? 'तळाची टीप (Footer Note)' : 'Optional Footer Note'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setData((prev) => ({ ...prev, showFooterNote: !prev.showFooterNote }))
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          data.showFooterNote
                            ? 'bg-[#7A0C2E] text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {data.showFooterNote
                          ? isMr
                            ? 'दाखवा'
                            : 'Shown'
                          : isMr
                          ? 'बंद'
                          : 'Off'}
                      </button>
                    </div>
                    {data.showFooterNote && (
                      <input
                        type="text"
                        value={data.footerNote}
                        onChange={(e) =>
                          setData((prev) => ({ ...prev, footerNote: e.target.value }))
                        }
                        className="w-full px-3 py-1.5 text-xs font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25"
                      />
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: Personal Details */}
            {activeTab === 'personal' &&
              renderFieldEditorGroup(
                'personalFields',
                data.personalHeading,
                (v) => setData((prev) => ({ ...prev, personalHeading: v })),
                data.showPersonalSection,
                () =>
                  setData((prev) => ({
                    ...prev,
                    showPersonalSection: !prev.showPersonalSection,
                  })),
                data.personalFields
              )}

            {/* TAB 3: Family Details */}
            {activeTab === 'family' &&
              renderFieldEditorGroup(
                'familyFields',
                data.familyHeading,
                (v) => setData((prev) => ({ ...prev, familyHeading: v })),
                data.showFamilySection,
                () =>
                  setData((prev) => ({
                    ...prev,
                    showFamilySection: !prev.showFamilySection,
                  })),
                data.familyFields
              )}

            {/* TAB 4: Contact & Expectations */}
            {activeTab === 'contact' &&
              renderFieldEditorGroup(
                'contactFields',
                data.contactHeading,
                (v) => setData((prev) => ({ ...prev, contactHeading: v })),
                data.showContactSection,
                () =>
                  setData((prev) => ({
                    ...prev,
                    showContactSection: !prev.showContactSection,
                  })),
                data.contactFields
              )}
          </div>

          {/* RIGHT COLUMN: Sticky Live A4 Preview + 100% Free Download Bar */}
          <div
            className={`lg:col-span-6 lg:sticky lg:top-20 space-y-4 ${
              mobilePane === 'edit' ? 'hidden lg:block' : 'block'
            }`}
          >
            {/* Free Download & Print Bar */}
            <div className="no-print bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {isMr
                      ? downloadGate.isAdmin
                        ? '३. लाईव्ह A4 प्रिव्ह्यू व मोफत डाउनलोड (Owner)'
                        : '३. लाईव्ह A4 प्रिव्ह्यू व डाउनलोड (₹2)'
                      : downloadGate.isAdmin
                      ? '3. Live A4 Preview & Free Download (Owner)'
                      : '3. Live A4 Preview & Download (₹2)'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {isMr
                      ? `सध्याचे टेम्पलेट: ${activeTemplate.nameMr} · ${downloadGate.isAdmin ? 'Owner मोफत' : 'प्रत्येक डाउनलोड ₹2'}`
                      : `Active Template: ${activeTemplate.nameEn} · ${downloadGate.isAdmin ? 'Owner Free' : '₹2 per download'}`}
                  </p>
                </div>
                <MakerOwnerFreeBadge isAdmin={downloadGate.isAdmin} lang={lang} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isExporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <FileDown className="w-4 h-4 text-amber-200 shrink-0" />
                  <span>
                    {isExporting === 'pdf'
                      ? isMr
                        ? 'तयार होत आहे...'
                        : 'Saving...'
                      : 'HD A4 PDF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJpg}
                  disabled={isExporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <ImageIcon className="w-4 h-4 shrink-0" />
                  <span>
                    {isExporting === 'jpg'
                      ? isMr
                        ? 'तयार होत आहे...'
                        : 'Saving...'
                      : 'HD JPG'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={isExporting !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {isExporting === 'png'
                      ? isMr
                        ? 'तयार होत आहे...'
                        : 'Saving...'
                      : 'HD PNG'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintBiodata}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold transition-colors cursor-pointer"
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

            {/* Live Printable A4 Biodata Sheet */}
            <div id="printable-biodata-sheet" className="w-full max-w-[680px] mx-auto">
              <MarathiBiodataPreview data={data} template={activeTemplate} />
            </div>
          </div>
        </section>

        {/* SECTION 3: How It Works (3 Simple Steps) */}
        <section
          id="how-it-works"
          className="no-print bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="max-w-2xl">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {isMr
                ? '३ सोप्या पायऱ्यांत मराठी विवाह बायोडाटा तयार करा'
                : 'Create Your Marriage Biodata in 3 Simple Steps'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {isMr
                ? 'कोणत्याही संगणक ज्ञानाशिवाय मोबाईल किंवा लॅपटॉपवरून झटपट तयार करा.'
                : 'Designed for effortless creation on Android phones and desktops.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                titleMr: 'टेम्पलेट व शुभ प्रतीक निवडा',
                descMr: `${BIODATA_TEMPLATES.length} डिझाईन्समधून (८ HD डिझाईन्स + १६ पारंपारिक व आधुनिक) आवडीचा साचा, फॉन्ट आणि श्री गणेश / ॐ / धम्मचक्र प्रतीक निवडा.`,
                titleEn: 'Pick a Free Frame & Emblem',
                descEn: `Choose from ${BIODATA_TEMPLATES.length} designs (8 HD designs + 16 classic frames) along with Marathi calligraphy fonts and religious emblems.`,
              },
              {
                step: '02',
                titleMr: 'वर / वधूची माहिती व फोटो भरा',
                descMr:
                  'वैयक्तिक माहिती, पत्रिका तपशील (रास, नक्षत्र, गोत्र), कौटुंबिक माहिती व संपर्क भरा. नको असलेली ओळ लपवा किंवा नवीन ओळ जोडा.',
                titleEn: 'Enter Details & Upload Photo',
                descEn:
                  'Fill personal, horoscope, family, and contact details. Adjust photo zoom and framing, hide unused rows, or add custom fields.',
              },
              {
                step: '03',
                titleMr: 'HD PDF / JPG डाउनलोड करा (₹2)',
                descMr:
                  'लाईव्ह A4 प्रिव्ह्यू तपासा आणि ₹2 UPI पेमेंटनंतर वॉटरमार्कशिवाय थेट प्रिंट-रेडी A4 PDF किंवा WhatsApp साठी HD JPG डाउनलोड करा.',
                titleEn: 'Download HD PDF or JPG (₹2)',
                descEn:
                  'Verify the live A4 preview and export print-ready A4 PDF, WhatsApp-ready JPG, or PNG after ₹2 UPI verification.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-xl bg-slate-50 border border-slate-200 p-5 space-y-2.5"
              >
                <span className="font-mono text-xs font-extrabold text-[#7A0C2E]">
                  STEP {item.step}
                </span>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  {isMr ? item.titleMr : item.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {isMr ? item.descMr : item.descEn}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: FAQ Accordion */}
        <section
          id="faq"
          className="no-print bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-5"
        >
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {isMr ? 'वारंवार विचारले जाणारे प्रश्न (FAQ)' : 'Frequently Asked Questions'}
            </h2>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.qEn} className="bg-white">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-bold text-slate-900">
                      {isMr ? item.qMr : item.qEn}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                        isOpen ? 'rotate-180 text-[#7A0C2E]' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {isMr ? item.aMr : item.aEn}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Full-Size Template Preview Modal */}
      {previewModalTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setPreviewModalTemplate(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {isMr ? previewModalTemplate.nameMr : previewModalTemplate.nameEn}
                </h3>
                <p className="text-xs text-slate-500">{previewModalTemplate.subtitleMr}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalTemplate(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto bg-slate-100 flex-1">
              <div className="max-w-[540px] mx-auto">
                <MarathiBiodataPreview data={data} template={previewModalTemplate} />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end gap-2 bg-white">
              <button
                type="button"
                onClick={() => setPreviewModalTemplate(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                {isMr ? 'बंद करा' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectTemplate(previewModalTemplate);
                  setPreviewModalTemplate(null);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-[#7A0C2E] hover:bg-[#5E0923] text-white cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>{isMr ? 'हे टेम्पलेट निवडा' : 'Use This Template'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved Drafts Manager Modal */}
      {showDraftsModal && (
        <div
          data-testid="drafts-modal"
          className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setShowDraftsModal(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full max-h-[88vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {isMr
                    ? `सेव्ह केलेले बायोडाटा ड्राफ्ट्स (${savedDrafts.length})`
                    : `Saved Biodata Drafts (${savedDrafts.length})`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isMr
                    ? 'सर्व ड्राफ्ट्स तुमच्याच ब्राउझरमध्ये खाजगी राहतात. दुसऱ्या PC/मोबाईलसाठी .json फाईल डाउनलोड करा.'
                    : 'All drafts stay private in this browser. Export a .json file to open on another device.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowDraftsModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close drafts modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={draftSearch}
                  onChange={(e) => setDraftSearch(e.target.value)}
                  placeholder={isMr ? 'नाव किंवा मोबाईल नंबर शोधा...' : 'Search name or phone...'}
                  data-testid="draft-search-input"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#7A0C2E]/25"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDraftsModal(false);
                  openSaveDraftPanel();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isMr ? 'सध्याचा सेव्ह करा' : 'Save Current'}</span>
              </button>
              <button
                type="button"
                onClick={() => draftImportInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#7A0C2E]" />
                <span>{isMr ? 'फाईल इम्पोर्ट (.json)' : 'Import .json'}</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
              {visibleDrafts.length === 0 ? (
                <div className="text-center py-10 space-y-2 text-slate-500">
                  <FolderOpen className="w-8 h-8 mx-auto text-slate-300" />
                  <p className="text-sm font-bold text-slate-700">
                    {savedDrafts.length === 0
                      ? isMr
                        ? 'अजून एकही ड्राफ्ट सेव्ह केलेला नाही'
                        : 'No saved drafts yet'
                      : isMr
                      ? 'शोध जुळणारा ड्राफ्ट सापडला नाही'
                      : 'No drafts match your search'}
                  </p>
                  <p className="text-xs">
                    {isMr
                      ? 'वरच्या "सध्याचा सेव्ह करा" बटणाने ग्राहकाची माहिती सेव्ह करा किंवा .json बॅकअप इम्पोर्ट करा.'
                      : 'Click "Save Current" to store this biodata or import a .json backup file.'}
                  </p>
                </div>
              ) : (
                visibleDrafts.map((rec) => {
                  const tpl = BIODATA_TEMPLATES.find((t) => t.id === rec.templateId);
                  const pct = calculateBiodataCompleteness(rec.data).percent;
                  const isCurrent = rec.id === activeDraftId;
                  const isConfirmingDelete = confirmDeleteDraftId === rec.id;
                  return (
                    <div
                      key={rec.id}
                      data-testid="draft-list-item"
                      className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-rose-50/50 border-[#7A0C2E]/40'
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 truncate">
                            {rec.name}
                          </p>
                          {isCurrent && (
                            <span className="text-[10px] font-bold text-[#7A0C2E] shrink-0">
                              {isMr ? 'सुरू' : 'Active'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {rec.phone ? `${rec.phone} · ` : ''}
                          {tpl ? (isMr ? tpl.nameMr : tpl.nameEn) : isMr ? 'टेम्पलेट' : 'Template'} ·{' '}
                          {pct}% · {formatDraftTimestamp(rec.updatedAt, isMr)}
                          {rec.photoOmittedDueToSize
                            ? isMr
                              ? ' · फोटोशिवाय'
                              : ' · No photo'
                            : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadDraftRecord(rec)}
                          data-testid="load-draft-btn"
                          className="px-3 py-1.5 rounded-lg bg-[#7A0C2E] hover:bg-[#5E0923] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          {isMr ? 'उघडा व बदला' : 'Edit'}
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerDownloadDraftFile(rec)}
                          title={isMr ? 'बॅकअप फाईल डाउनलोड (.json)' : 'Download .json backup'}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 border border-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          <FileJson className="w-3.5 h-3.5" />
                          <span>.json</span>
                        </button>
                        {isConfirmingDelete ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteDraft(rec.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            {isMr ? 'नक्की काढा?' : 'Confirm?'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDraftId(rec.id)}
                            title={isMr ? 'ड्राफ्ट डिलीट करा' : 'Delete draft'}
                            aria-label={isMr ? `${rec.name} डिलीट करा` : `Delete ${rec.name}`}
                            className="p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 border border-slate-200 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
              <span>
                {isMr
                  ? 'टीप: दुसऱ्या कॉम्प्युटरवर उघडायचे असल्यास किंवा ग्राहकाकडून पुढे करेक्शन येणार असल्यास ".json" फाईल सेव्ह करून ठेवा.'
                  : 'Tip: Download the .json file to keep a full backup including photo across devices.'}
              </span>
              <button
                type="button"
                onClick={handleExportCurrentDraftFile}
                className="font-bold text-[#7A0C2E] hover:underline cursor-pointer whitespace-nowrap"
              >
                {isMr ? 'सध्याची .json फाईल डाउनलोड करा' : 'Download current .json'}
              </button>
            </div>
          </div>
        </div>
      )}

      <MakerDownloadGateModal toolId="biodata-maker" lang={lang} gate={downloadGate} />
    </div>
  );
};
