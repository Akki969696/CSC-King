export type WeddingCategory =
  | 'all'
  | 'traditional'
  | 'paithani'
  | 'royal'
  | 'floral'
  | 'ganpati'
  | 'peacock'
  | 'temple'
  | 'modern'
  | 'minimal'
  | 'photo'
  | 'favorites';

export type WeddingFontId =
  | 'noto-serif'
  | 'tiro-marathi'
  | 'rozha-one'
  | 'yatra-one'
  | 'kalam'
  | 'noto-sans';

export type WeddingTextAlign = 'left' | 'center' | 'right';

export type WeddingPhotoShape = 'arch' | 'circle' | 'rounded' | 'square';

export type WeddingArtworkStyle =
  | 'illustrated'
  | 'traditional'
  | 'paithani';

export type WeddingLayoutMode =
  | 'scene-bottom'
  | 'side-by-side'
  | 'split-column'
  | 'right-focus'
  | 'left-wave'
  | 'classic-center';

export type DraggableBlockId =
  | 'header'
  | 'photo'
  | 'couple'
  | 'parents'
  | 'datetime'
  | 'venue'
  | 'events'
  | 'hosts';

export interface BlockTransform {
  dx: number;
  dy: number;
  fontSizeScale?: number; // 0.75 to 1.5
  color?: string;
  align?: WeddingTextAlign;
}

export interface WeddingFontOption {
  id: WeddingFontId;
  nameMr: string;
  nameEn: string;
  previewText: string;
  cssFamily: string;
  headingFamily: string;
}

export interface WeddingTemplate {
  id: string;
  category: Exclude<WeddingCategory, 'all' | 'favorites'>;
  artworkStyle: WeddingArtworkStyle;
  layoutMode: WeddingLayoutMode;
  bgImage?: string;
  contentTopPx?: number;
  contentBottomPx?: number;
  contentSidePx?: number;
  cardFrameTint?: string;
  nameMr: string;
  nameEn: string;
  subtitleMr: string;
  subtitleEn: string;
  bgColor: string;
  bgSecondary: string;
  primaryColor: string;
  accentColor: string;
  textColor: string;
  mutedTextColor: string;
  surfaceTint: string;
  defaultFontId: WeddingFontId;
  defaultShowPhoto: boolean;
  isDark?: boolean;
}

export interface WeddingInvitationData {
  // Header & Greeting
  headerMantra: string;
  cardHeading: string;

  // 14 Required Wedding Fields
  brideName: string;
  groomName: string;
  brideFather: string;
  brideMother: string;
  groomFather: string;
  groomMother: string;
  weddingDate: string;
  weddingTime: string;
  venueName: string;
  venueAddress: string;
  hostsName: string;
  haldiEvent: string;
  receptionEvent: string;
  specialMessage: string;

  // Optional Section Toggles
  showHaldi: boolean;
  showReception: boolean;
  showMessage: boolean;

  // Customization
  fontId: WeddingFontId;
  globalFontScale: number; // 0.85 to 1.25
  globalAlign: WeddingTextAlign;
  customTextColor: string | null;
  customAccentColor: string | null;
  customBgColor: string | null;

  // Photo Customization
  photoDataUrl: string | null;
  showPhoto: boolean;
  photoShape: WeddingPhotoShape;
  photoSize: number; // 72 to 176 px on 540x756 logical stage
  photoZoom: number; // 1.0 to 1.8

  // Per-block drag positions & overrides
  blocks: Record<DraggableBlockId, BlockTransform>;
}
