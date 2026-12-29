export type BiodataBorderStyle =
  | 'ornate-double'
  | 'temple-arch'
  | 'floral-corners'
  | 'paithani-dots'
  | 'diamond-frame'
  | 'scallop-corner'
  | 'royal-band'
  | 'palace-crest'
  | 'minimal-gold'
  | 'classic-double';

export type BiodataHeaderStyle =
  | 'filled-band'
  | 'underline-ornament'
  | 'tinted-bar'
  | 'centered-crest';

export type BiodataTemplateCategory =
  | 'all'
  | 'wedding-style'
  | 'traditional'
  | 'royal'
  | 'floral'
  | 'modern';

export type BiodataLayoutMode =
  | 'classic-frame'
  | 'illustrated-standard'
  | 'illustrated-split'
  | 'illustrated-wave'
  | 'illustrated-right-focus'
  | 'illustrated-scene';

export interface BiodataSafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export type DeityIconId =
  | 'ganesh'
  | 'om'
  | 'swastik'
  | 'kalash'
  | 'dhamma'
  | 'cross'
  | 'crescent'
  | 'none';

export type MandalaWatermarkId =
  | 'lotus-mandala'
  | 'sunburst-chakra'
  | 'peacock-floral'
  | 'paithani-star'
  | 'kalash-ring'
  | 'royal-jaali'
  | 'rangoli-bloom'
  | 'shree-yantra'
  | 'none';

export type PhotoShape = 'rectangle' | 'rounded' | 'oval' | 'circle';

export type FontSizeScale = 'compact' | 'standard' | 'large';

export type BiodataFontId =
  | 'noto-sans'
  | 'noto-serif'
  | 'tiro-marathi'
  | 'rozha-one'
  | 'yatra-one'
  | 'kalam';

export interface BiodataFontOption {
  id: BiodataFontId;
  labelMr: string;
  labelEn: string;
  cssFamily: string;
  headingFamily: string;
}

export const BIODATA_FONTS: BiodataFontOption[] = [
  {
    id: 'noto-sans',
    labelMr: 'नोटो मराठी (स्वच्छ आधुनिक)',
    labelEn: 'Noto Sans Marathi',
    cssFamily: "'Noto Sans Devanagari', 'DM Sans', sans-serif",
    headingFamily: "'Noto Sans Devanagari', 'Plus Jakarta Sans', sans-serif",
  },
  {
    id: 'noto-serif',
    labelMr: 'नोटो सेरिफ (पारंपारिक अभिजात)',
    labelEn: 'Noto Serif Marathi',
    cssFamily: "'Noto Serif Devanagari', 'Noto Sans Devanagari', serif",
    headingFamily: "'Rozha One', 'Noto Serif Devanagari', serif",
  },
  {
    id: 'tiro-marathi',
    labelMr: 'तिरो मराठी (शाही छपाई)',
    labelEn: 'Tiro Marathi Classic',
    cssFamily: "'Tiro Devanagari Marathi', 'Noto Serif Devanagari', serif",
    headingFamily: "'Tiro Devanagari Marathi', 'Noto Serif Devanagari', serif",
  },
  {
    id: 'rozha-one',
    labelMr: 'रोझा सुलेखन (भव्य शीर्षक)',
    labelEn: 'Rozha Royal Calligraphy',
    cssFamily: "'Noto Serif Devanagari', serif",
    headingFamily: "'Rozha One', 'Noto Serif Devanagari', serif",
  },
  {
    id: 'yatra-one',
    labelMr: 'यात्रा उत्सव (कॅलिग्राफी)',
    labelEn: 'Yatra Festive Brush',
    cssFamily: "'Noto Sans Devanagari', sans-serif",
    headingFamily: "'Yatra One', 'Noto Sans Devanagari', cursive",
  },
  {
    id: 'kalam',
    labelMr: 'कलम हस्तलिखित (नाजूक)',
    labelEn: 'Kalam Handwritten',
    cssFamily: "'Kalam', 'Noto Sans Devanagari', cursive",
    headingFamily: "'Kalam', 'Noto Serif Devanagari', cursive",
  },
];

export function getBiodataFontOption(fontId?: BiodataFontId): BiodataFontOption {
  return BIODATA_FONTS.find((f) => f.id === fontId) || BIODATA_FONTS[0];
}

export function getBiodataFontFamily(fontId?: BiodataFontId): string {
  return getBiodataFontOption(fontId).cssFamily;
}

export function getBiodataHeadingFamily(fontId?: BiodataFontId): string {
  return getBiodataFontOption(fontId).headingFamily;
}

export interface BiodataTemplate {
  id: string;
  category: Exclude<BiodataTemplateCategory, 'all' | 'wedding-style'>;
  nameMr: string;
  nameEn: string;
  subtitleMr: string;
  paperBg: string;
  primary: string;
  accent: string;
  sectionBg: string;
  textColor: string;
  labelColor: string;
  borderStyle: BiodataBorderStyle;
  headerStyle: BiodataHeaderStyle;
  defaultWatermark: MandalaWatermarkId;
  // Wedding-card-style HD illustrated artwork properties
  layoutMode?: BiodataLayoutMode;
  artworkKey?: string;
  isWeddingStyle?: boolean;
  isDark?: boolean;
  safeInsets?: BiodataSafeInsets;
  panelBg?: string;
  panelBorder?: string;
  splitLeftBg?: string;
  splitLeftText?: string;
  splitLeftAccent?: string;
  defaultFontId?: BiodataFontId;
  cardFrameTint?: string;
}

export interface BiodataField {
  id: string;
  label: string;
  value: string;
  enabled: boolean;
}

export interface MarathiBiodataData {
  deityIcon: DeityIconId;
  deityText: string;
  docTitle: string;
  photoDataUrl: string | null;
  showPhoto: boolean;
  photoShape: PhotoShape;
  photoZoom?: number; // 1.0 to 1.6
  photoOffsetY?: number; // 0 to 100 (object-position vertical %)
  fontFamily?: BiodataFontId;
  fontSize: FontSizeScale;
  watermarkStyle: 'auto' | MandalaWatermarkId;
  watermarkOpacity: number;
  showPersonalSection: boolean;
  personalHeading: string;
  personalFields: BiodataField[];
  showFamilySection: boolean;
  familyHeading: string;
  familyFields: BiodataField[];
  showContactSection: boolean;
  contactHeading: string;
  contactFields: BiodataField[];
  showFooterNote: boolean;
  footerNote: string;
}

export const BIODATA_TEMPLATE_CATEGORIES: {
  id: BiodataTemplateCategory;
  labelMr: string;
  labelEn: string;
}[] = [
  { id: 'all', labelMr: 'सर्व डिझाईन्स', labelEn: 'All Designs' },
  { id: 'wedding-style', labelMr: 'लग्नपत्रिका स्टाईल (HD)', labelEn: 'Wedding Style (HD)' },
  { id: 'royal', labelMr: 'शाही व सुवर्ण', labelEn: 'Royal Gold' },
  { id: 'traditional', labelMr: 'पारंपारिक', labelEn: 'Traditional' },
  { id: 'floral', labelMr: 'फ्लोरल व पैठणी', labelEn: 'Floral & Paithani' },
  { id: 'modern', labelMr: 'आधुनिक स्वच्छ', labelEn: 'Modern Clean' },
];

export const MANDALA_WATERMARKS: { id: MandalaWatermarkId; labelMr: string }[] = [
  { id: 'lotus-mandala', labelMr: 'कमळ मंडला' },
  { id: 'sunburst-chakra', labelMr: 'सूर्यचक्र मंडला' },
  { id: 'peacock-floral', labelMr: 'मोरपंख मंडला' },
  { id: 'paithani-star', labelMr: 'पैठणी अष्टकोन' },
  { id: 'kalash-ring', labelMr: 'मंगल तोरण' },
  { id: 'royal-jaali', labelMr: 'राजवाडी जाळी' },
  { id: 'rangoli-bloom', labelMr: 'शुभ रांगोळी' },
  { id: 'shree-yantra', labelMr: 'श्री यंत्र मंडला' },
  { id: 'none', labelMr: 'वॉटरमार्क नाही' },
];

export function getBiodataLayoutMode(template: BiodataTemplate): BiodataLayoutMode {
  return template.layoutMode || 'classic-frame';
}

export function isIllustratedTemplate(template: BiodataTemplate): boolean {
  return Boolean(template.artworkKey) && getBiodataLayoutMode(template) !== 'classic-frame';
}

export function filterBiodataTemplates(
  templates: BiodataTemplate[],
  category: BiodataTemplateCategory
): BiodataTemplate[] {
  if (category === 'all') return templates;
  if (category === 'wedding-style') {
    return templates.filter((t) => Boolean(t.isWeddingStyle));
  }
  return templates.filter((t) => t.category === category);
}

export const BIODATA_TEMPLATES: BiodataTemplate[] = [
  // =========================================================================
  // 8 HD ILLUSTRATED WEDDING-CARD-STYLE MARATHI BIODATA DESIGNS
  // =========================================================================
  {
    id: 'wd-rosegold-pastel-floral',
    category: 'floral',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-standard',
    artworkKey: 'rosegold-pastel-floral',
    safeInsets: { top: 28.5, right: 9.5, bottom: 9.5, left: 9.5 },
    cardFrameTint: '#FDECF0',
    defaultFontId: 'kalam',
    nameMr: 'रोझ गोल्ड गुलाबी पुष्पमंगल',
    nameEn: 'Blush Rose-Gold Watercolor',
    subtitleMr: 'कोमल गुलाबी फुले · रोझ-गोल्ड कमान व सुवर्ण गणराज',
    paperBg: '#FFF7F8',
    primary: '#8F2149',
    accent: '#C77966',
    sectionBg: 'rgba(143, 33, 73, 0.08)',
    textColor: '#301A23',
    labelColor: '#8F2149',
    borderStyle: 'floral-corners',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-emerald-peacock-floral',
    category: 'floral',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-standard',
    artworkKey: 'emerald-peacock-floral',
    safeInsets: { top: 26.5, right: 9.5, bottom: 19.5, left: 9.5 },
    cardFrameTint: '#DFF5E7',
    defaultFontId: 'noto-serif',
    nameMr: 'हिरवे पान व मोरपंखी गणराज',
    nameEn: 'Botanical Emerald & Peacock',
    subtitleMr: 'हिरव्या पानांची कमान, सुवर्ण गणराज व मोरपंखी जोडी',
    paperBg: '#FAFDF9',
    primary: '#0E5C36',
    accent: '#B88324',
    sectionBg: 'rgba(14, 92, 54, 0.08)',
    textColor: '#192E22',
    labelColor: '#0E5C36',
    borderStyle: 'floral-corners',
    headerStyle: 'underline-ornament',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-haldi-banana-leaf',
    category: 'traditional',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-standard',
    artworkKey: 'haldi-banana-leaf',
    safeInsets: { top: 29.5, right: 8.5, bottom: 16, left: 8.5 },
    cardFrameTint: '#FEF3D1',
    defaultFontId: 'yatra-one',
    nameMr: 'हळद-कुंकू केळीचे पान व झेंडू',
    nameEn: 'Marigold Toran & Banana Leaf',
    subtitleMr: 'ताजी केळीची पाने, झेंडूची माळ, गणराज व मंगल कलश',
    paperBg: '#FFF9E4',
    primary: '#A81717',
    accent: '#D47B0A',
    sectionBg: 'rgba(168, 23, 23, 0.08)',
    textColor: '#2B170A',
    labelColor: '#961616',
    borderStyle: 'scallop-corner',
    headerStyle: 'filled-band',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-temple-bells-shehnai',
    category: 'traditional',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-standard',
    artworkKey: 'temple-bells-shehnai',
    safeInsets: { top: 33.5, right: 15, bottom: 14, left: 15 },
    cardFrameTint: '#FBEBD6',
    defaultFontId: 'tiro-marathi',
    nameMr: 'सुवर्ण मंदिर स्तंभ व शहनाई',
    nameEn: 'Golden Temple Pillars & Bells',
    subtitleMr: 'कोरीव सुवर्ण स्तंभ, घंटा, श्री गणेश व मंगल शहनाई',
    paperBg: '#FDF6E7',
    primary: '#7C1D14',
    accent: '#C27E1B',
    sectionBg: 'rgba(124, 29, 20, 0.08)',
    textColor: '#2B170E',
    labelColor: '#7C1D14',
    borderStyle: 'temple-arch',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-royal-blue-saffron-wave',
    category: 'modern',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-wave',
    artworkKey: 'royal-blue-saffron-wave',
    safeInsets: { top: 5.5, right: 5.5, bottom: 5.5, left: 49 },
    cardFrameTint: '#E4EEFF',
    defaultFontId: 'noto-serif',
    nameMr: 'केसरी-निळा पैठणी लहरी गणराज',
    nameEn: 'Royal Navy & Saffron Wave',
    subtitleMr: 'डावीकडे निळी-केसरी कशिदाकारी व उजवीकडे बायोडाटा',
    paperBg: '#FFFCF4',
    primary: '#133172',
    accent: '#D4620B',
    sectionBg: 'rgba(19, 49, 114, 0.08)',
    textColor: '#1D2130',
    labelColor: '#133172',
    borderStyle: 'diamond-frame',
    headerStyle: 'filled-band',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-crimson-gold-wave',
    category: 'traditional',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-wave',
    artworkKey: 'crimson-gold-wave',
    safeInsets: { top: 5.5, right: 6, bottom: 5.5, left: 44.5 },
    cardFrameTint: '#FDE4E4',
    defaultFontId: 'noto-serif',
    nameMr: 'कुंकू लाल-सुवर्ण लहरी गणराज',
    nameEn: 'Crimson & Gold Paisley Wave',
    subtitleMr: 'डावीकडे सिंदूरी-सुवर्ण कैरी नक्षी, श्री गणेश व समई',
    paperBg: '#FFFCF4',
    primary: '#9E121B',
    accent: '#CF7E16',
    sectionBg: 'rgba(158, 18, 27, 0.08)',
    textColor: '#2B1513',
    labelColor: '#9E121B',
    borderStyle: 'ornate-double',
    headerStyle: 'filled-band',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-saffron-seated-ganesh',
    category: 'traditional',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-right-focus',
    artworkKey: 'saffron-seated-ganesh',
    safeInsets: { top: 24, right: 6.5, bottom: 5.5, left: 7 },
    cardFrameTint: '#FCE5EE',
    defaultFontId: 'yatra-one',
    nameMr: 'सूर्योदय गणपती व झेंडू तोरण',
    nameEn: 'Saffron Toran & Seated Ganesh',
    subtitleMr: 'सणसणीत झेंडू तोरण · तळाशी तेजस्वी सिंहासन गणराज',
    paperBg: '#FFFDF6',
    primary: '#B51D12',
    accent: '#D97706',
    sectionBg: 'rgba(181, 29, 18, 0.08)',
    textColor: '#2C160C',
    labelColor: '#9E190F',
    borderStyle: 'scallop-corner',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'none',
  },
  {
    id: 'wd-pink-lotus-ganesh',
    category: 'floral',
    isWeddingStyle: true,
    isDark: false,
    layoutMode: 'illustrated-right-focus',
    artworkKey: 'pink-lotus-ganesh',
    safeInsets: { top: 23, right: 6.5, bottom: 5.5, left: 7 },
    cardFrameTint: '#FDEBF2',
    defaultFontId: 'kalam',
    nameMr: 'कमळपुष्प व तेजस्वी गणराज',
    nameEn: 'Pink Lotus & Jasmine Ganesh',
    subtitleMr: 'कमळ-मोगरा तोरण · तळाशी गुलाबी कमळावरील श्री गणेश',
    paperBg: '#FFFBF8',
    primary: '#A1184B',
    accent: '#C9822B',
    sectionBg: 'rgba(161, 24, 75, 0.08)',
    textColor: '#2E1621',
    labelColor: '#8F1542',
    borderStyle: 'floral-corners',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'none',
  },

  // =========================================================================
  // 16 CLASSIC VECTOR FRAME + MANDALA MARATHI BIODATA DESIGNS
  // =========================================================================
  {
    id: 'royal-maroon-gold',
    category: 'royal',
    nameMr: 'राजेशाही मरून व सोनेरी',
    nameEn: 'Royal Maroon & Gold',
    subtitleMr: 'कमळ मंडला · दुहेरी सुवर्ण बॉर्डर',
    paperBg: '#FFFDF7',
    primary: '#7A0C2E',
    accent: '#C6922E',
    sectionBg: '#FAF0E1',
    textColor: '#231815',
    labelColor: '#660D28',
    borderStyle: 'ornate-double',
    headerStyle: 'filled-band',
    defaultWatermark: 'lotus-mandala',
  },
  {
    id: 'shubh-saffron',
    category: 'traditional',
    nameMr: 'मंगल भगवा व सुवर्ण',
    nameEn: 'Shubh Saffron Temple',
    subtitleMr: 'सूर्यचक्र मंडला · मंदिर कमान',
    paperBg: '#FFFBF2',
    primary: '#B44108',
    accent: '#D9822B',
    sectionBg: '#FDEEDB',
    textColor: '#241812',
    labelColor: '#8E3204',
    borderStyle: 'temple-arch',
    headerStyle: 'centered-crest',
    defaultWatermark: 'sunburst-chakra',
  },
  {
    id: 'gulabi-floral',
    category: 'floral',
    nameMr: 'शाही गुलाबी फ्लोरल',
    nameEn: 'Rose Floral Elegance',
    subtitleMr: 'मोरपंख मंडला · फुलांचे कोपरे',
    paperBg: '#FFF8FB',
    primary: '#51001B',
    accent: '#D15C8E',
    sectionBg: '#FCEAF2',
    textColor: '#26171E',
    labelColor: '#51001B',
    borderStyle: 'floral-corners',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'peacock-floral',
  },
  {
    id: 'peshwai-emerald',
    category: 'floral',
    nameMr: 'पेशवाई हिरवा व सोनेरी',
    nameEn: 'Peshwai Emerald Gold',
    subtitleMr: 'पैठणी अष्टकोन · सुवर्ण ठिपके',
    paperBg: '#F9FDF9',
    primary: '#0F5132',
    accent: '#C4912F',
    sectionBg: '#E8F5EC',
    textColor: '#14261C',
    labelColor: '#0E482C',
    borderStyle: 'paithani-dots',
    headerStyle: 'filled-band',
    defaultWatermark: 'paithani-star',
  },
  {
    id: 'rajasi-navy',
    category: 'modern',
    nameMr: 'राजसी निळा व मोती',
    nameEn: 'Royal Navy & Pearl',
    subtitleMr: 'राजवाडी जाळी · डायमंड कॉर्नर',
    paperBg: '#F9FBFE',
    primary: '#162D59',
    accent: '#B98C36',
    sectionBg: '#EBF1FA',
    textColor: '#161E2E',
    labelColor: '#162D59',
    borderStyle: 'diamond-frame',
    headerStyle: 'underline-ornament',
    defaultWatermark: 'royal-jaali',
  },
  {
    id: 'kumkum-crimson',
    category: 'traditional',
    nameMr: 'पारंपारिक लाल कुंकू',
    nameEn: 'Traditional Kumkum Red',
    subtitleMr: 'शुभ रांगोळी · मंगल कुंकू',
    paperBg: '#FFFAF8',
    primary: '#A31621',
    accent: '#D49A2A',
    sectionBg: '#FCEBE9',
    textColor: '#261414',
    labelColor: '#8A111B',
    borderStyle: 'scallop-corner',
    headerStyle: 'filled-band',
    defaultWatermark: 'rangoli-bloom',
  },
  {
    id: 'chandan-copper',
    category: 'traditional',
    nameMr: 'चंदन आणि तांबूस',
    nameEn: 'Sandalwood & Copper',
    subtitleMr: 'मंगल तोरण · चंदन पान',
    paperBg: '#FDF7EE',
    primary: '#6D3418',
    accent: '#B87333',
    sectionBg: '#F6E8D5',
    textColor: '#291A11',
    labelColor: '#632E14',
    borderStyle: 'royal-band',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'kalash-ring',
  },
  {
    id: 'jamuni-paithani',
    category: 'floral',
    nameMr: 'जामुनी पैठणी व सुवर्ण',
    nameEn: 'Purple Paithani Gold',
    subtitleMr: 'श्री यंत्र मंडला · पैठणी नक्षी',
    paperBg: '#FCF9FF',
    primary: '#4A1857',
    accent: '#C59333',
    sectionBg: '#F3E8F9',
    textColor: '#221428',
    labelColor: '#4A1857',
    borderStyle: 'paithani-dots',
    headerStyle: 'centered-crest',
    defaultWatermark: 'shree-yantra',
  },
  {
    id: 'nirmal-classic',
    category: 'modern',
    nameMr: 'निर्मळ पांढरा क्लासिक',
    nameEn: 'Minimal Ivory Classic',
    subtitleMr: 'नाजूक कमळ मंडला · आधुनिक',
    paperBg: '#FFFFFF',
    primary: '#262626',
    accent: '#B68934',
    sectionBg: '#F4F2EE',
    textColor: '#181818',
    labelColor: '#2B2B2B',
    borderStyle: 'minimal-gold',
    headerStyle: 'underline-ornament',
    defaultWatermark: 'lotus-mandala',
  },
  {
    id: 'suvarna-mahal',
    category: 'royal',
    nameMr: 'सुवर्ण महाल आर्च',
    nameEn: 'Golden Palace Arch',
    subtitleMr: 'राजवाडी जाळी · सुवर्ण कमान',
    paperBg: '#FFFCF2',
    primary: '#5E2B0C',
    accent: '#C78E20',
    sectionBg: '#FAF0D4',
    textColor: '#26190E',
    labelColor: '#5E2B0C',
    borderStyle: 'palace-crest',
    headerStyle: 'centered-crest',
    defaultWatermark: 'royal-jaali',
  },
  {
    id: 'morpankhi-teal',
    category: 'royal',
    nameMr: 'मोरपंखी निळा व सुवर्ण',
    nameEn: 'Peacock Teal Royal',
    subtitleMr: 'मोरपंख मंडला · शाही कमान',
    paperBg: '#F6FCFB',
    primary: '#0E4F5C',
    accent: '#C9962C',
    sectionBg: '#E3F4F3',
    textColor: '#102A30',
    labelColor: '#0E4F5C',
    borderStyle: 'palace-crest',
    headerStyle: 'filled-band',
    defaultWatermark: 'peacock-floral',
  },
  {
    id: 'suvarna-kamal',
    category: 'traditional',
    nameMr: 'सुवर्ण कमळ व हळद',
    nameEn: 'Golden Lotus & Haldi',
    subtitleMr: 'कमळ मंडला · मंगल पिवळी छटा',
    paperBg: '#FFFDF0',
    primary: '#9A3412',
    accent: '#D97706',
    sectionBg: '#FEF3C7',
    textColor: '#2C180B',
    labelColor: '#8B2D0F',
    borderStyle: 'scallop-corner',
    headerStyle: 'centered-crest',
    defaultWatermark: 'lotus-mandala',
  },
  {
    id: 'dhamma-neela',
    category: 'modern',
    nameMr: 'धम्म निळा व मोती',
    nameEn: 'Dhamma Blue Heritage',
    subtitleMr: 'कमळ मंडला · शांत निळी बॉर्डर',
    paperBg: '#F8FAFF',
    primary: '#1E3A8A',
    accent: '#CA8A04',
    sectionBg: '#E8EEFF',
    textColor: '#172554',
    labelColor: '#1E3A8A',
    borderStyle: 'ornate-double',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'sunburst-chakra',
  },
  {
    id: 'peshwai-darbar',
    category: 'royal',
    nameMr: 'पेशवाई लाल-सुवर्ण दरबार',
    nameEn: 'Peshwai Durbar Gold',
    subtitleMr: 'मंगल तोरण · राजवाडा बॉर्डर',
    paperBg: '#FFF8F3',
    primary: '#7F1D1D',
    accent: '#B45309',
    sectionBg: '#FEEAD8',
    textColor: '#291512',
    labelColor: '#7F1D1D',
    borderStyle: 'royal-band',
    headerStyle: 'filled-band',
    defaultWatermark: 'kalash-ring',
  },
  {
    id: 'mogra-pastel',
    category: 'floral',
    nameMr: 'मोगरा व गुलाब पेस्टल',
    nameEn: 'Mogra Rose Pastel',
    subtitleMr: 'शुभ रांगोळी · नाजूक पुष्पकोपरे',
    paperBg: '#FFF9FA',
    primary: '#9D174D',
    accent: '#BE185D',
    sectionBg: '#FCE7F3',
    textColor: '#311321',
    labelColor: '#831843',
    borderStyle: 'floral-corners',
    headerStyle: 'underline-ornament',
    defaultWatermark: 'rangoli-bloom',
  },
  {
    id: 'executive-slate',
    category: 'modern',
    nameMr: 'आधुनिक स्लेट व सुवर्ण',
    nameEn: 'Modern Slate Executive',
    subtitleMr: 'स्वच्छ आधुनिक · कमीत कमी नक्षी',
    paperBg: '#FFFFFF',
    primary: '#1E293B',
    accent: '#B45309',
    sectionBg: '#F1F5F9',
    textColor: '#0F172A',
    labelColor: '#1E293B',
    borderStyle: 'minimal-gold',
    headerStyle: 'tinted-bar',
    defaultWatermark: 'none',
  },
];

export const DEITY_OPTIONS: { id: DeityIconId; labelMr: string; labelEn: string; defaultMantra: string }[] = [
  { id: 'ganesh', labelMr: 'श्री गणेश', labelEn: 'Ganesh', defaultMantra: '|| श्री गणेशाय नमः ||' },
  { id: 'om', labelMr: 'ॐ प्रतीक', labelEn: 'Om', defaultMantra: '|| ॐ नमः शिवाय ||' },
  { id: 'swastik', labelMr: 'स्वस्तिक', labelEn: 'Swastik', defaultMantra: '|| श्री कुलस्वामिनी प्रसन्न ||' },
  { id: 'kalash', labelMr: 'मंगल कलश', labelEn: 'Kalash', defaultMantra: '|| श्री स्वामी समर्थ ||' },
  { id: 'dhamma', labelMr: 'धम्मचक्र', labelEn: 'Dhamma', defaultMantra: '|| नमो बुद्धाय ||' },
  { id: 'cross', labelMr: 'क्रॉस', labelEn: 'Cross', defaultMantra: '|| प्रभू येशू कृपा ||' },
  { id: 'crescent', labelMr: 'चांद-तारा', labelEn: 'Crescent', defaultMantra: 'बिस्मिल्लाहिर रहमानिर रहीम' },
  { id: 'none', labelMr: 'प्रतीक नाही', labelEn: 'None', defaultMantra: '|| श्री गणेशाय नमः ||' },
];

export const MANTRA_PRESETS: string[] = [
  '|| श्री गणेशाय नमः ||',
  '|| श्री कुलस्वामिनी प्रसन्न ||',
  '|| श्री स्वामी समर्थ ||',
  '|| ॐ नमः शिवाय ||',
  '|| श्री दत्त प्रसन्न ||',
  '|| श्री विठ्ठल रुक्मिणी प्रसन्न ||',
  '|| नमो बुद्धाय ||',
  '|| जय भवानी जय शिवाजी ||',
];

export const TITLE_PRESETS: string[] = [
  'विवाह बायोडाटा',
  'परिचय पत्र',
  'वैयक्तिक परिचय पत्र',
  'विवाह परिचय पत्र',
  'MARRIAGE BIODATA',
];

export const QUICK_FIELD_SUGGESTIONS: Record<
  'personalFields' | 'familyFields' | 'contactFields',
  string[]
> = {
  personalFields: [
    'गोत्र',
    'देवक',
    'आहार (शाकाहारी / मांसाहारी)',
    'छंद (Hobbies)',
    'व्यसन',
    'वैवाहिक स्थिती',
    'मातृभाषा',
  ],
  familyFields: [
    'आजोबांचे नाव',
    'चुलते (काका)',
    'मामाचे गाव',
    'कौटुंबिक मालमत्ता / शेती',
    'बहिणीचे पती (मेहुणे)',
  ],
  contactFields: [
    'ई-मेल (Email)',
    'WhatsApp क्रमांक',
    'लग्नाबाबत अपेक्षा',
    'संपर्काची वेळ',
  ],
};

export function resolveWatermarkId(
  data: Pick<MarathiBiodataData, 'watermarkStyle'>,
  template: BiodataTemplate
): MandalaWatermarkId {
  return data.watermarkStyle === 'auto' ? template.defaultWatermark : data.watermarkStyle;
}

export function createSampleMarathiBiodata(variant: 'groom' | 'bride' | 'english' = 'groom'): MarathiBiodataData {
  if (variant === 'bride') {
    return {
      deityIcon: 'ganesh',
      deityText: '|| श्री गणेशाय नमः ||',
      docTitle: 'विवाह बायोडाटा',
      photoDataUrl: null,
      showPhoto: true,
      photoShape: 'rounded',
      photoZoom: 1,
      photoOffsetY: 20,
      fontFamily: 'noto-sans',
      fontSize: 'standard',
      watermarkStyle: 'auto',
      watermarkOpacity: 0.1,
      showPersonalSection: true,
      personalHeading: 'वैयक्तिक माहिती',
      personalFields: [
        { id: 'p-name', label: 'संपूर्ण नाव', value: 'कु. साक्षी राजेंद्र पाटील', enabled: true },
        { id: 'p-dob', label: 'जन्मतारीख', value: '१२ मार्च १९९९', enabled: true },
        { id: 'p-time', label: 'जन्मवेळ', value: 'सकाळी १०:१५ वाजता', enabled: true },
        { id: 'p-place', label: 'जन्मस्थळ', value: 'कोल्हापूर, महाराष्ट्र', enabled: true },
        { id: 'p-caste', label: 'धर्म व जात', value: 'हिंदू - मराठा (९६ कुळी)', enabled: true },
        { id: 'p-kuldaivat', label: 'कुलदैवत / देवक', value: 'महालक्ष्मी (कोल्हापूर) / पंचपल्लव', enabled: true },
        { id: 'p-rashi', label: 'रास / नक्षत्र', value: 'मकर / श्रवण', enabled: true },
        { id: 'p-nadi', label: 'नाडी / गण / मंगळ', value: 'अंत्य · देव गण · मंगळ नाही', enabled: true },
        { id: 'p-height', label: 'उंची व वर्ण', value: '५ फूट ४ इंच · गोरा', enabled: true },
        { id: 'p-blood', label: 'रक्तगट', value: 'O+ (पॉझिटिव्ह)', enabled: true },
        { id: 'p-edu', label: 'शिक्षण', value: 'M.Sc. (Computer Science), शिवाजी विद्यापीठ', enabled: true },
        { id: 'p-job', label: 'नोकरी / व्यवसाय', value: 'सॉफ्टवेअर डेव्हलपर, पुणे (MNC कंपनी)', enabled: true },
        { id: 'p-income', label: 'वार्षिक उत्पन्न', value: '₹ ९,५०,०००/- प्रतिवर्ष', enabled: true },
      ],
      showFamilySection: true,
      familyHeading: 'कौटुंबिक माहिती',
      familyFields: [
        { id: 'f-father', label: 'वडिलांचे नाव', value: 'श्री. राजेंद्र वसंतराव पाटील', enabled: true },
        { id: 'f-father-occ', label: 'वडिलांचा व्यवसाय', value: 'शासकीय सेवा (निवृत्त) व शेती', enabled: true },
        { id: 'f-mother', label: 'आईचे नाव', value: 'सौ. मीना राजेंद्र पाटील', enabled: true },
        { id: 'f-mother-occ', label: 'आईचा व्यवसाय', value: 'गृहिणी', enabled: true },
        { id: 'f-brother', label: 'भाऊ', value: '१ लहान भाऊ (अविवाहित - B.Tech)', enabled: true },
        { id: 'f-sister', label: 'बहीण', value: 'नाही', enabled: true },
        { id: 'f-mama', label: 'आजोळ (मामा)', value: 'श्री. संजय कदम (सातारा)', enabled: true },
        { id: 'f-relatives', label: 'नातेवाईक', value: 'देशमुख, जाधव, शिंदे, कदम, सावंत', enabled: true },
      ],
      showContactSection: true,
      contactHeading: 'संपर्क व पत्ता',
      contactFields: [
        { id: 'c-phone1', label: 'मोबाईल क्रमांक १', value: '+९१ ९८२२११३३४४', enabled: true },
        { id: 'c-phone2', label: 'मोबाईल क्रमांक २', value: '+९१ ८५३०८३८७८१', enabled: true },
        { id: 'c-curr-addr', label: 'सध्याचा पत्ता', value: 'बाणेर, पुणे - ४११०४५', enabled: true },
        { id: 'c-perm-addr', label: 'मूळ गाव / पत्ता', value: 'मु. पो. रणदिवेवाडी, महाराष्ट्र', enabled: true },
        { id: 'c-exp', label: 'अपेक्षा', value: 'सुशिक्षित, निर्व्यसनी व समजूतदार जोडीदार', enabled: true },
      ],
      showFooterNote: false,
      footerNote: 'वरील सर्व माहिती सत्य व अचूक आहे.',
    };
  }

  if (variant === 'english') {
    return {
      deityIcon: 'ganesh',
      deityText: '|| Shri Ganeshaya Namah ||',
      docTitle: 'MARRIAGE BIODATA',
      photoDataUrl: null,
      showPhoto: true,
      photoShape: 'rounded',
      photoZoom: 1,
      photoOffsetY: 20,
      fontFamily: 'noto-sans',
      fontSize: 'standard',
      watermarkStyle: 'auto',
      watermarkOpacity: 0.1,
      showPersonalSection: true,
      personalHeading: 'Personal Details',
      personalFields: [
        { id: 'p-name', label: 'Full Name', value: 'Rohan Suresh Deshmukh', enabled: true },
        { id: 'p-dob', label: 'Date of Birth', value: '15 August 1997', enabled: true },
        { id: 'p-time', label: 'Time of Birth', value: '08:30 AM', enabled: true },
        { id: 'p-place', label: 'Place of Birth', value: 'Satara, Maharashtra', enabled: true },
        { id: 'p-caste', label: 'Religion / Caste', value: 'Hindu - Maratha (96 Kuli)', enabled: true },
        { id: 'p-kuldaivat', label: 'Kuldaivat / Devak', value: 'Tuljabhavani / Vad', enabled: true },
        { id: 'p-rashi', label: 'Rashi / Nakshatra', value: 'Dhanu / Moola', enabled: true },
        { id: 'p-nadi', label: 'Nadi / Gan / Manglik', value: 'Aadya · Dev Gan · Non-Manglik', enabled: true },
        { id: 'p-height', label: 'Height & Complexion', value: '5 ft 10 in · Fair', enabled: true },
        { id: 'p-blood', label: 'Blood Group', value: 'B+ Positive', enabled: true },
        { id: 'p-edu', label: 'Education', value: 'B.E. (Computer Engineering), Pune University', enabled: true },
        { id: 'p-job', label: 'Occupation', value: 'Senior Software Engineer, Pune', enabled: true },
        { id: 'p-income', label: 'Annual Income', value: '₹ 12,00,000 per annum', enabled: true },
      ],
      showFamilySection: true,
      familyHeading: 'Family Details',
      familyFields: [
        { id: 'f-father', label: 'Father’s Name', value: 'Mr. Suresh Balwant Deshmukh', enabled: true },
        { id: 'f-father-occ', label: 'Father’s Occupation', value: 'Agriculture & Own Business', enabled: true },
        { id: 'f-mother', label: 'Mother’s Name', value: 'Mrs. Sunita Suresh Deshmukh', enabled: true },
        { id: 'f-mother-occ', label: 'Mother’s Occupation', value: 'Homemaker', enabled: true },
        { id: 'f-brother', label: 'Brother', value: '1 Younger Brother (Unmarried - Pursuing MBA)', enabled: true },
        { id: 'f-sister', label: 'Sister', value: '1 Elder Sister (Married)', enabled: true },
        { id: 'f-mama', label: 'Maternal Uncle (Mama)', value: 'Mr. Rajendra Vitthal Patil (Karad, Satara)', enabled: true },
        { id: 'f-relatives', label: 'Relatives Surnames', value: 'Patil, Jadhav, Shinde, Kadam, Randive', enabled: true },
      ],
      showContactSection: true,
      contactHeading: 'Contact & Address',
      contactFields: [
        { id: 'c-phone1', label: 'Mobile Number 1', value: '+91 98220 01122', enabled: true },
        { id: 'c-phone2', label: 'Mobile Number 2', value: '+91 85308 38781', enabled: true },
        { id: 'c-curr-addr', label: 'Current Address', value: 'Kothrud, Pune - 411038', enabled: true },
        { id: 'c-perm-addr', label: 'Native Place', value: 'At Post Randivewadi, Maharashtra', enabled: true },
        { id: 'c-exp', label: 'Expectations', value: 'Well-educated, caring and family-oriented partner', enabled: true },
      ],
      showFooterNote: false,
      footerNote: 'All details provided above are true and accurate.',
    };
  }

  return {
    deityIcon: 'ganesh',
    deityText: '|| श्री गणेशाय नमः ||',
    docTitle: 'विवाह बायोडाटा',
    photoDataUrl: null,
    showPhoto: true,
    photoShape: 'rounded',
    photoZoom: 1,
    photoOffsetY: 20,
    fontFamily: 'noto-sans',
    fontSize: 'standard',
    watermarkStyle: 'auto',
    watermarkOpacity: 0.1,
    showPersonalSection: true,
    personalHeading: 'वैयक्तिक माहिती',
    personalFields: [
      { id: 'p-name', label: 'संपूर्ण नाव', value: 'चि. रोहन सुरेश देशमुख', enabled: true },
      { id: 'p-dob', label: 'जन्मतारीख', value: '१५ ऑगस्ट १९९७', enabled: true },
      { id: 'p-time', label: 'जन्मवेळ', value: 'सकाळी ०८:३० वाजता', enabled: true },
      { id: 'p-place', label: 'जन्मस्थळ', value: 'सातारा, महाराष्ट्र', enabled: true },
      { id: 'p-caste', label: 'धर्म व जात', value: 'हिंदू - मराठा (९६ कुळी)', enabled: true },
      { id: 'p-kuldaivat', label: 'कुलदैवत / देवक', value: 'तुळजाभवानी / वड', enabled: true },
      { id: 'p-rashi', label: 'रास / नक्षत्र', value: 'धनु / मूळ', enabled: true },
      { id: 'p-nadi', label: 'नाडी / गण / मंगळ', value: 'आद्य · देव गण · मंगळ नाही', enabled: true },
      { id: 'p-height', label: 'उंची व वर्ण', value: '५ फूट १० इंच · गोरा', enabled: true },
      { id: 'p-blood', label: 'रक्तगट', value: 'B+ (पॉझिटिव्ह)', enabled: true },
      { id: 'p-edu', label: 'शिक्षण', value: 'B.E. (कॉम्प्युटर इंजिनिअरिंग), पुणे विद्यापीठ', enabled: true },
      { id: 'p-job', label: 'नोकरी / व्यवसाय', value: 'सॉफ्टवेअर इंजिनिअर, पुणे (IT कंपनी)', enabled: true },
      { id: 'p-income', label: 'वार्षिक उत्पन्न', value: '₹ १२,००,०००/- प्रतिवर्ष', enabled: true },
    ],
    showFamilySection: true,
    familyHeading: 'कौटुंबिक माहिती',
    familyFields: [
      { id: 'f-father', label: 'वडिलांचे नाव', value: 'श्री. सुरेश बळवंत देशमुख', enabled: true },
      { id: 'f-father-occ', label: 'वडिलांचा व्यवसाय', value: 'शेती व स्वतःचा व्यवसाय', enabled: true },
      { id: 'f-mother', label: 'आईचे नाव', value: 'सौ. सुनीता सुरेश देशमुख', enabled: true },
      { id: 'f-mother-occ', label: 'आईचा व्यवसाय', value: 'गृहिणी', enabled: true },
      { id: 'f-brother', label: 'भाऊ', value: '१ लहान भाऊ (अविवाहित - MBA शिक्षण सुरू)', enabled: true },
      { id: 'f-sister', label: 'बहीण', value: '१ मोठी बहीण (विवाहित)', enabled: true },
      { id: 'f-mama', label: 'आजोळ (मामा)', value: 'श्री. राजेंद्र विठ्ठल पाटील (कराड, जि. सातारा)', enabled: true },
      { id: 'f-relatives', label: 'नातेवाईक', value: 'पाटील, जाधव, शिंदे, कदम, रणदिवे', enabled: true },
    ],
    showContactSection: true,
    contactHeading: 'संपर्क व पत्ता',
    contactFields: [
      { id: 'c-phone1', label: 'मोबाईल क्रमांक १', value: '+९१ ९८२२००११२२', enabled: true },
      { id: 'c-phone2', label: 'मोबाईल क्रमांक २', value: '+९१ ८५३०८३८७८१', enabled: true },
      { id: 'c-curr-addr', label: 'सध्याचा पत्ता', value: 'कोथरूड, पुणे - ४११०३८', enabled: true },
      { id: 'c-perm-addr', label: 'मूळ गाव / पत्ता', value: 'मु. पो. रणदिवेवाडी, महाराष्ट्र', enabled: true },
      { id: 'c-exp', label: 'अपेक्षा', value: 'सुशिक्षित, समजूतदार व सुसंस्कारी जोडीदार', enabled: true },
    ],
    showFooterNote: false,
    footerNote: 'वरील सर्व माहिती सत्य व अचूक आहे.',
  };
}

export function createBlankMarathiBiodata(): MarathiBiodataData {
  const sample = createSampleMarathiBiodata('groom');
  return {
    ...sample,
    photoDataUrl: null,
    personalFields: sample.personalFields.map((f) => ({ ...f, value: '' })),
    familyFields: sample.familyFields.map((f) => ({ ...f, value: '' })),
    contactFields: sample.contactFields.map((f) => ({ ...f, value: '' })),
  };
}

export function calculateBiodataCompleteness(data: MarathiBiodataData): {
  filled: number;
  total: number;
  percent: number;
} {
  let total = 1;
  let filled = data.showPhoto && data.photoDataUrl ? 1 : 0;
  if (!data.showPhoto) {
    total = 0;
    filled = 0;
  }

  const countGroup = (enabledSection: boolean, fields: BiodataField[]) => {
    if (!enabledSection) return;
    for (const f of fields) {
      if (!f.enabled) continue;
      total += 1;
      if (f.value.trim().length > 0) filled += 1;
    }
  };

  countGroup(data.showPersonalSection, data.personalFields);
  countGroup(data.showFamilySection, data.familyFields);
  countGroup(data.showContactSection, data.contactFields);

  const percent = total === 0 ? 0 : Math.round((filled / total) * 100);
  return { filled, total, percent };
}
