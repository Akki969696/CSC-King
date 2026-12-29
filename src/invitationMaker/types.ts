export type InvitationCategoryId =
  | 'lagna-patrika'
  | 'sakharpuda'
  | 'haldi'
  | 'mehendi'
  | 'dohale-jevan'
  | 'barse-namakaran'
  | 'vadhdivas'
  | 'vastushanti'
  | 'gruhapravesh'
  | 'satyanarayan'
  | 'ganeshotsav'
  | 'dharmik'
  | 'lagna-vadhdivas'
  | 'munj-upanayan'
  | 'itar-karyakram';

export type InvitationStyleId =
  | 'traditional-maharashtrian'
  | 'royal-gold'
  | 'red-gold'
  | 'peacock-design'
  | 'floral-design'
  | 'ganpati-design'
  | 'minimal-modern'
  | 'pastel-elegant'
  | 'nature-theme'
  | 'premium-royal';

export type InvitationLayoutId =
  | 'temple-arch'
  | 'royal-crest'
  | 'split-ribbon'
  | 'peacock-canopy'
  | 'botanical-wreath'
  | 'sacred-sanctum'
  | 'editorial-asymmetric'
  | 'arch-window'
  | 'canopy-botanical'
  | 'palace-durbar';

export type InvitationBorderStyle =
  | 'paithani-double'
  | 'jharokha-gold'
  | 'lotus-frame'
  | 'peacock-arch'
  | 'floral-garland'
  | 'temple-pillars'
  | 'geometric-hairline'
  | 'pearl-arch'
  | 'vine-frame'
  | 'peshwai-durbar';

export type InvitationPatternId =
  | 'paithani-dots'
  | 'jali-lattice'
  | 'mandala-halo'
  | 'peacock-feathers'
  | 'marigold-petals'
  | 'sacred-rays'
  | 'swiss-grid'
  | 'watercolor-wash'
  | 'botanical-leaves'
  | 'royal-damask';

export type InvitationMotifId =
  | 'ganpati'
  | 'kalash'
  | 'peacock'
  | 'lotus'
  | 'rings'
  | 'marigold'
  | 'paisley'
  | 'cradle'
  | 'cake'
  | 'home'
  | 'om-diya'
  | 'laurel'
  | 'vedic-sun'
  | 'lantern'
  | 'toran';

export type InvitationFontId =
  | 'tiro-marathi'
  | 'noto-serif'
  | 'rozha-one'
  | 'yatra-one'
  | 'kalam'
  | 'amita'
  | 'gotu'
  | 'noto-sans';

export type PhotoFrameShape = 'circle' | 'arch' | 'rounded' | 'oval';

export type DraggableBlockKey =
  | 'invocation'
  | 'title'
  | 'honoree'
  | 'details'
  | 'schedule'
  | 'venue'
  | 'host'
  | 'photo';

export interface BlockOffset {
  x: number; // SVG canvas coordinate offset (-180..180)
  y: number; // SVG canvas coordinate offset (-220..220)
}

export interface InvitationPalette {
  bgStart: string;
  bgEnd: string;
  surface: string;
  primary: string;
  secondary: string;
  accent: string;
  text: string;
  mutedText: string;
  border: string;
  isDark: boolean;
}

export interface InvitationTemplate {
  id: string;
  categoryId: InvitationCategoryId;
  nameMr: string;
  nameEn: string;
  styleId: InvitationStyleId;
  styleLabelMr: string;
  styleLabelEn: string;
  layout: InvitationLayoutId;
  borderStyle: InvitationBorderStyle;
  pattern: InvitationPatternId;
  motif: InvitationMotifId;
  secondaryMotif: InvitationMotifId;
  fontId: InvitationFontId;
  photoShape: PhotoFrameShape;
  palette: InvitationPalette;
  hasToran?: boolean;
  hasCornerOrnaments?: boolean;
  hasMandalaBackdrop?: boolean;
  headerAlignment?: 'center' | 'left';
  isCustom?: boolean;
  createdAt?: string;
}

export interface InvitationContentData {
  invocation: string;
  title: string;
  subtitle: string;
  honoreePrimary: string;
  honoreeSecondary: string;
  bodyMessage: string;
  eventDate: string;
  eventTime: string;
  venue: string;
  hostLine: string;
  rsvpPhone: string;
  footerBlessing: string;
  photoDataUrl: string | null;
  showPhoto: boolean;
  photoShape: PhotoFrameShape;
  photoScale: number;
}

export interface InvitationCategoryMeta {
  id: InvitationCategoryId;
  order: number;
  nameMr: string;
  nameEn: string;
  shortDescMr: string;
  shortDescEn: string;
  defaultMotif: InvitationMotifId;
  secondaryMotif: InvitationMotifId;
  sampleMr: Omit<InvitationContentData, 'photoDataUrl' | 'showPhoto' | 'photoShape' | 'photoScale'>;
  sampleEn: Omit<InvitationContentData, 'photoDataUrl' | 'showPhoto' | 'photoShape' | 'photoScale'>;
}

export interface InvitationFontOption {
  id: InvitationFontId;
  labelMr: string;
  labelEn: string;
  cssFamily: string;
  headingWeight: number;
}

export interface EditorOverrides {
  primaryColor: string | null;
  accentColor: string | null;
  bgColor: string | null;
  textColor: string | null;
  fontId: InvitationFontId | null;
  fontScale: number; // 0.85 to 1.2
  offsets: Record<DraggableBlockKey, BlockOffset>;
}
