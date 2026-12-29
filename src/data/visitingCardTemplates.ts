import type { MandalaWatermarkId } from './biodataTemplates';

export type VisitingCardLayout =
  | 'diagonal-split'
  | 'left-accent-bar'
  | 'heritage-wave'
  | 'dark-luxury'
  | 'emerald-frame'
  | 'boutique-blush'
  | 'modern-ribbon'
  | 'minimal-top-line'
  | 'craft-border'
  | 'royal-corners';

export type CardLogoShape = 'circle' | 'rounded' | 'square';
export type CardFontScale = 'compact' | 'standard' | 'large';

export interface VisitingCardTemplate {
  id: string;
  nameMr: string;
  subtitleMr: string;
  layout: VisitingCardLayout;
  bg: string;
  surfaceAlt: string;
  primary: string;
  accent: string;
  textColor: string;
  mutedColor: string;
  isDark?: boolean;
  defaultWatermark: MandalaWatermarkId;
}

export interface VisitingCardData {
  businessName: string;
  tagline: string;
  ownerName: string;
  designation: string;
  phone1: string;
  phone2: string;
  emailOrWeb: string;
  address: string;
  servicesLine: string;
  logoDataUrl: string | null;
  showLogo: boolean;
  logoShape: CardLogoShape;
  fontSize: CardFontScale;
  watermarkStyle: 'auto' | MandalaWatermarkId;
  watermarkOpacity: number;
  watermarkX: number | null;
  watermarkY: number | null;
  watermarkScale: number;
  showCutGuides: boolean;
}

export const CARD_WATERMARK_CHOICES: { id: MandalaWatermarkId; labelMr: string }[] = [
  { id: 'lotus-mandala', labelMr: 'कमळ मंडला' },
  { id: 'sunburst-chakra', labelMr: 'सूर्यचक्र' },
  { id: 'paithani-star', labelMr: 'पैठणी अष्टकोन' },
  { id: 'royal-jaali', labelMr: 'राजवाडी जाळी' },
  { id: 'rangoli-bloom', labelMr: 'शुभ रांगोळी' },
  { id: 'none', labelMr: 'नाही' },
];

export const VISITING_CARD_TEMPLATES: VisitingCardTemplate[] = [
  {
    id: 'royal-burgundy-gold',
    nameMr: 'राजेशाही मरून व सोनेरी',
    subtitleMr: 'तिरकी शाही पट्टी व सुवर्ण किनार',
    layout: 'diagonal-split',
    bg: '#FFFDF9',
    surfaceAlt: '#51001B',
    primary: '#51001B',
    accent: '#D4A13E',
    textColor: '#1E1418',
    mutedColor: '#5A454D',
    defaultWatermark: 'lotus-mandala',
  },
  {
    id: 'corporate-navy-gold',
    nameMr: 'कॉर्पोरेट नेव्ही व सुवर्ण',
    subtitleMr: 'डावी शाही पट्टी · व्यावसायिक लुक',
    layout: 'left-accent-bar',
    bg: '#FFFFFF',
    surfaceAlt: '#13294B',
    primary: '#13294B',
    accent: '#C89B3C',
    textColor: '#162032',
    mutedColor: '#4E5D75',
    defaultWatermark: 'royal-jaali',
  },
  {
    id: 'saffron-seva-kendra',
    nameMr: 'मंगल भगवा सेवा केंद्र',
    subtitleMr: 'पारंपारिक केशरी व सुवर्ण लहरी',
    layout: 'heritage-wave',
    bg: '#FFFBF2',
    surfaceAlt: '#B44108',
    primary: '#B44108',
    accent: '#E0912B',
    textColor: '#261810',
    mutedColor: '#6E4B35',
    defaultWatermark: 'sunburst-chakra',
  },
  {
    id: 'dark-luxury-gold',
    nameMr: 'डार्क लक्झरी ब्लॅक गोल्ड',
    subtitleMr: 'प्रीमियम काळे कार्ड व सोनेरी अक्षरे',
    layout: 'dark-luxury',
    bg: '#151519',
    surfaceAlt: '#222128',
    primary: '#E6B84C',
    accent: '#D49E32',
    textColor: '#FAF7F0',
    mutedColor: '#C5BEAF',
    isDark: true,
    defaultWatermark: 'royal-jaali',
  },
  {
    id: 'peshwai-emerald-card',
    nameMr: 'पेशवाई हिरवा व सोनेरी',
    subtitleMr: 'दुहेरी सुवर्ण फ्रेम · कृषी व व्यवसाय',
    layout: 'emerald-frame',
    bg: '#F8FDF9',
    surfaceAlt: '#0F5132',
    primary: '#0F5132',
    accent: '#C79430',
    textColor: '#13261C',
    mutedColor: '#40604E',
    defaultWatermark: 'paithani-star',
  },
  {
    id: 'gulabi-boutique',
    nameMr: 'शाही गुलाबी बुटीक',
    subtitleMr: 'सौम्य गुलाबी पान व गडद बरगंडी',
    layout: 'boutique-blush',
    bg: '#FFF6FA',
    surfaceAlt: '#4D0026',
    primary: '#4D0026',
    accent: '#EB7FAF',
    textColor: '#28131D',
    mutedColor: '#664354',
    defaultWatermark: 'peacock-floral',
  },
  {
    id: 'modern-blue-tech',
    nameMr: 'आधुनिक निळा टेक',
    subtitleMr: 'डिजीटल सेवा व ऑफिससाठी आधुनिक पट्टी',
    layout: 'modern-ribbon',
    bg: '#FFFFFF',
    surfaceAlt: '#1D4ED8',
    primary: '#1E3A8A',
    accent: '#0EA5E9',
    textColor: '#0F172A',
    mutedColor: '#475569',
    defaultWatermark: 'none',
  },
  {
    id: 'classic-minimal-white',
    nameMr: 'क्लासिक पांढरा मिनिमल',
    subtitleMr: 'स्वच्छ आधुनिक औपचारिक डिझाईन',
    layout: 'minimal-top-line',
    bg: '#FFFFFF',
    surfaceAlt: '#1F2937',
    primary: '#1F2937',
    accent: '#B68934',
    textColor: '#111827',
    mutedColor: '#4B5563',
    defaultWatermark: 'lotus-mandala',
  },
  {
    id: 'chandan-copper-craft',
    nameMr: 'चंदन आणि तांबूस क्राफ्ट',
    subtitleMr: 'उबदार चंदन पान व ताम्र बॉर्डर',
    layout: 'craft-border',
    bg: '#FDF7EE',
    surfaceAlt: '#6D3418',
    primary: '#6D3418',
    accent: '#C47B35',
    textColor: '#28180F',
    mutedColor: '#6A4B3A',
    defaultWatermark: 'rangoli-bloom',
  },
  {
    id: 'royal-plum-corners',
    nameMr: 'रॉयल जांभळा व सुवर्ण',
    subtitleMr: 'नक्षीदार कोपरे व प्रीमियम पैठणी रंग',
    layout: 'royal-corners',
    bg: '#FCF8FF',
    surfaceAlt: '#4A1857',
    primary: '#4A1857',
    accent: '#C89634',
    textColor: '#211226',
    mutedColor: '#5D4466',
    defaultWatermark: 'shree-yantra',
  },
];

export function resolveCardWatermarkId(
  data: Pick<VisitingCardData, 'watermarkStyle'>,
  template: VisitingCardTemplate
): MandalaWatermarkId {
  return data.watermarkStyle === 'auto' ? template.defaultWatermark : data.watermarkStyle;
}

export function resolveCardWatermarkPos(
  data: Pick<VisitingCardData, 'watermarkX' | 'watermarkY'>,
  template: Pick<VisitingCardTemplate, 'layout'>
): { xPct: number; yPct: number } {
  const defaultX =
    template.layout === 'left-accent-bar'
      ? 66
      : template.layout === 'modern-ribbon'
      ? 40
      : 76;
  const defaultY = 58;
  return {
    xPct: typeof data.watermarkX === 'number' ? data.watermarkX : defaultX,
    yPct: typeof data.watermarkY === 'number' ? data.watermarkY : defaultY,
  };
}

export function createSampleVisitingCardData(): VisitingCardData {
  return {
    businessName: 'CSC King',
    tagline: 'अधिकृत CSC व सर्व शासकीय ऑनलाईन नागरी सुविधा केंद्र',
    ownerName: 'अक्षय अशोक सावंत',
    designation: 'अधिकृत केंद्र संचालक (VLE)',
    phone1: '+91 8530838781',
    phone2: 'सकाळी ९ ते रात्री ८ वाजेपर्यंत',
    emailOrWeb: 'randivewadisevakendra@gmail.com',
    address: 'मु. पो. रणदिवेवाडी, महाराष्ट्र',
    servicesLine: '७/१२ उतारा · उत्पन्न/रहिवासी दाखले · पॅन व आधार प्रिंट · झेरॉक्स व फोटो',
    logoDataUrl: null,
    showLogo: true,
    logoShape: 'circle',
    fontSize: 'standard',
    watermarkStyle: 'auto',
    watermarkOpacity: 0.09,
    watermarkX: null,
    watermarkY: null,
    watermarkScale: 1,
    showCutGuides: true,
  };
}

export function createBlankVisitingCardData(): VisitingCardData {
  return {
    businessName: '',
    tagline: '',
    ownerName: '',
    designation: '',
    phone1: '',
    phone2: '',
    emailOrWeb: '',
    address: '',
    servicesLine: '',
    logoDataUrl: null,
    showLogo: true,
    logoShape: 'circle',
    fontSize: 'standard',
    watermarkStyle: 'auto',
    watermarkOpacity: 0.09,
    watermarkX: null,
    watermarkY: null,
    watermarkScale: 1,
    showCutGuides: true,
  };
}

export function calculateVisitingCardCompleteness(data: VisitingCardData): {
  filled: number;
  total: number;
  percent: number;
} {
  const checks = [
    data.businessName.trim().length > 0,
    data.tagline.trim().length > 0,
    data.ownerName.trim().length > 0,
    data.designation.trim().length > 0,
    data.phone1.trim().length > 0,
    data.address.trim().length > 0,
    data.servicesLine.trim().length > 0,
    data.emailOrWeb.trim().length > 0,
  ];
  if (data.showLogo) {
    checks.push(Boolean(data.logoDataUrl));
  }
  const filled = checks.filter(Boolean).length;
  const total = checks.length;
  const percent = total === 0 ? 0 : Math.round((filled / total) * 100);
  return { filled, total, percent };
}
