import { INVITATION_CATEGORIES, INVITATION_STYLES } from './categories';
import type {
  InvitationBorderStyle,
  InvitationCategoryId,
  InvitationFontId,
  InvitationLayoutId,
  InvitationMotifId,
  InvitationPalette,
  InvitationPatternId,
  InvitationStyleId,
  InvitationTemplate,
  PhotoFrameShape,
} from './types';

interface StyleArchitecture {
  styleId: InvitationStyleId;
  layout: InvitationLayoutId;
  borderStyle: InvitationBorderStyle;
  pattern: InvitationPatternId;
  fontId: InvitationFontId;
  photoShape: PhotoFrameShape;
  hasToran: boolean;
  hasCornerOrnaments: boolean;
  hasMandalaBackdrop: boolean;
  headerAlignment: 'center' | 'left';
  motifOverride?: InvitationMotifId;
}

/**
 * 10 genuinely distinct architectural compositions so every template within a category
 * has a different layout, border geometry, background pattern, typography, and ornamental structure.
 */
export const TEN_STYLE_ARCHITECTURES: StyleArchitecture[] = [
  {
    styleId: 'traditional-maharashtrian',
    layout: 'temple-arch',
    borderStyle: 'paithani-double',
    pattern: 'paithani-dots',
    fontId: 'tiro-marathi',
    photoShape: 'circle',
    hasToran: true,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: false,
    headerAlignment: 'center',
  },
  {
    styleId: 'royal-gold',
    layout: 'royal-crest',
    borderStyle: 'jharokha-gold',
    pattern: 'jali-lattice',
    fontId: 'rozha-one',
    photoShape: 'arch',
    hasToran: false,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: true,
    headerAlignment: 'center',
  },
  {
    styleId: 'red-gold',
    layout: 'split-ribbon',
    borderStyle: 'lotus-frame',
    pattern: 'mandala-halo',
    fontId: 'kalam',
    photoShape: 'oval',
    hasToran: true,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: false,
    headerAlignment: 'center',
  },
  {
    styleId: 'peacock-design',
    layout: 'peacock-canopy',
    borderStyle: 'peacock-arch',
    pattern: 'peacock-feathers',
    fontId: 'yatra-one',
    photoShape: 'circle',
    hasToran: false,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: true,
    headerAlignment: 'center',
    motifOverride: 'peacock',
  },
  {
    styleId: 'floral-design',
    layout: 'botanical-wreath',
    borderStyle: 'floral-garland',
    pattern: 'marigold-petals',
    fontId: 'amita',
    photoShape: 'circle',
    hasToran: false,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: false,
    headerAlignment: 'center',
    motifOverride: 'marigold',
  },
  {
    styleId: 'ganpati-design',
    layout: 'sacred-sanctum',
    borderStyle: 'temple-pillars',
    pattern: 'sacred-rays',
    fontId: 'noto-serif',
    photoShape: 'arch',
    hasToran: true,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: true,
    headerAlignment: 'center',
    motifOverride: 'ganpati',
  },
  {
    styleId: 'minimal-modern',
    layout: 'editorial-asymmetric',
    borderStyle: 'geometric-hairline',
    pattern: 'swiss-grid',
    fontId: 'noto-sans',
    photoShape: 'rounded',
    hasToran: false,
    hasCornerOrnaments: false,
    hasMandalaBackdrop: false,
    headerAlignment: 'left',
  },
  {
    styleId: 'pastel-elegant',
    layout: 'arch-window',
    borderStyle: 'pearl-arch',
    pattern: 'watercolor-wash',
    fontId: 'gotu',
    photoShape: 'arch',
    hasToran: false,
    hasCornerOrnaments: false,
    hasMandalaBackdrop: false,
    headerAlignment: 'center',
  },
  {
    styleId: 'nature-theme',
    layout: 'canopy-botanical',
    borderStyle: 'vine-frame',
    pattern: 'botanical-leaves',
    fontId: 'gotu',
    photoShape: 'oval',
    hasToran: false,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: false,
    headerAlignment: 'center',
    motifOverride: 'lotus',
  },
  {
    styleId: 'premium-royal',
    layout: 'palace-durbar',
    borderStyle: 'peshwai-durbar',
    pattern: 'royal-damask',
    fontId: 'rozha-one',
    photoShape: 'arch',
    hasToran: true,
    hasCornerOrnaments: true,
    hasMandalaBackdrop: true,
    headerAlignment: 'center',
  },
];

/**
 * Curated unique Marathi & English template names for every single one of the 150 templates (15 × 10).
 */
const CATEGORY_TEMPLATE_NAMES: Record<InvitationCategoryId, [string, string][]> = {
  'lagna-patrika': [
    ['पैठणी मंगल विवाह', 'Paithani Mangal Wedding'],
    ['सुवर्ण राजवाडा विवाह', 'Suvarna Rajwada Gold'],
    ['कुंकू-सुवर्ण सप्तपदी', 'Kumkum Gold Saptapadi'],
    ['मोरपंख राजस लग्न', 'Mayur Pankh Royal Wedding'],
    ['पुष्पमाळ शुभमंगल', 'Pushpamal Floral Wedding'],
    ['श्री गणेश मंगलमंडप', 'Shri Ganesh Sanctum'],
    ['आधुनिक सुबक विवाह', 'Minimal Ivory Wedding'],
    ['गुलाब पाकळी पेस्टल', 'Rose Petal Pastel'],
    ['कमळ सरोवर निसर्ग विवाह', 'Lotus Garden Heritage'],
    ['पेशवाई शाही दरबार', 'Peshwai Durbar Royal'],
  ],
  sakharpuda: [
    ['पारंपारिक वाङ्निश्चय', 'Paithani Vangnishchay'],
    ['सुवर्ण अंगठी सोहळा', 'Royal Gold Ring Crest'],
    ['सिंदूरी साखरपुडा', 'Crimson Gold Sakharpuda'],
    ['मोरपिसी स्नेहबंध', 'Peacock Plume Promise'],
    ['बकुळ पुष्प साखरपुडा', 'Bakul Floral Engagement'],
    ['गणेश आशीर्वाद वाङ्निश्चय', 'Ganpati Blessings Ring'],
    ['स्वच्छ आधुनिक साखरपुडा', 'Modern Editorial Ring'],
    ['मोती पेस्टल गोड क्षण', 'Pearl Blush Engagement'],
    ['निसर्ग पर्ण स्नेहबंध', 'Botanical Leaf Promise'],
    ['राजेशाही साखरपुडा', 'Imperial Durbar Engagement'],
  ],
  haldi: [
    ['महाराष्ट्रीयन हळद कळस', 'Paithani Turmeric Kalash'],
    ['सुवर्ण हळदी महोत्सव', 'Golden Marigold Crest'],
    ['हळदी-कुंकू मंगल रंग', 'Vermilion Saffron Haldi'],
    ['मोरपंख हळदी आनंद', 'Peacock Plume Haldi'],
    ['झेंडू पुष्प वर्षाव', 'Marigold Cascade Haldi'],
    ['श्री गणेश हळदी पूजन', 'Ganpati Auspicious Haldi'],
    ['आधुनिक पिवळी छटा', 'Modern Sunshine Haldi'],
    ['लिंबू-पेस्टल हळदी', 'Soft Lemon Pastel Haldi'],
    ['केळीपान हळदी अंगण', 'Banana Leaf Garden Haldi'],
    ['शाही सुवर्ण हळदी सोहळा', 'Royal Saffron Palace Haldi'],
  ],
  mehendi: [
    ['पारंपारिक हिरवी मेहंदी', 'Traditional Henna Paithani'],
    ['सुवर्ण नक्षी मेहंदी', 'Royal Gold Henna'],
    ['लाल-हिरवी नक्षीदार मेहंदी', 'Ruby & Henna Ribbon'],
    ['मोरपंख मेहंदी रास', 'Peacock Emerald Mehendi'],
    ['मोगरा-फुलं मेहंदी बाग', 'Jasmine Floral Mehendi'],
    ['श्री गणेश मेहंदी मंगल', 'Ganpati Sanctum Mehendi'],
    ['मिनिमल हिरवी रेषा', 'Minimal Sage Mehendi'],
    ['पिस्ता पेस्टल मेहंदी', 'Pistachio Pastel Mehendi'],
    ['पर्णलता निसर्ग मेहंदी', 'Botanical Vine Mehendi'],
    ['राजेशाही निझामी मेहंदी', 'Imperial Emerald Durbar'],
  ],
  'dohale-jevan': [
    ['ओटीभरण पारंपारिक झोपाळा', 'Traditional Oti Dohale'],
    ['सुवर्ण चांदणे डोहाळे', 'Royal Gold Crescent'],
    ['कुंकुम-सुवर्ण मातृत्व', 'Crimson Gold Blessings'],
    ['मोरपंख गोड चाहूल', 'Peacock Feather Cradle'],
    ['पुष्प झोपाळा डोहाळे', 'Floral Swing Baby Shower'],
    ['श्री गणेश बालगोपाळ कृपा', 'Ganpati Sanctum Blessing'],
    ['आधुनिक सौम्य डोहाळे', 'Minimal Modern Baby'],
    ['गुलाबी पेस्टल चाहूल', 'Blush Pastel Arrival'],
    ['हिरवे पान निसर्ग डोहाळे', 'Nature Garden Dohale'],
    ['शाही राजवाडा डोहाळे', 'Premium Royal Cradle'],
  ],
  'barse-namakaran': [
    ['पारंपारिक पाळणा बारसे', 'Traditional Cradle Barse'],
    ['सुवर्ण मुकुट नामकरण', 'Royal Gold Naming Crest'],
    ['लाल-सुवर्ण शुभ नामकरण', 'Crimson Gold Barse'],
    ['मोरपंख बाळकृष्ण बारसे', 'Peacock Plume Naming'],
    ['फुलांचा पाळणा बारसे', 'Floral Wreath Barse'],
    ['श्री गणेश बालसंस्कार', 'Ganpati Blessing Barse'],
    ['आधुनिक सुबक बारसे', 'Minimal Clean Naming'],
    ['आभाळ निळे पेस्टल बारसे', 'Sky Pastel Cradle'],
    ['उपवन निसर्ग नामकरण', 'Botanical Meadow Barse'],
    ['शाही राजकुमार नामकरण', 'Imperial Crown Naming'],
  ],
  vadhdivas: [
    ['पारंपारिक अभीष्टचिंतन', 'Traditional Abhishtachintan'],
    ['सुवर्ण ज्युबिली वाढदिवस', 'Royal Gold Birthday'],
    ['उत्सवी लाल-सुवर्ण सोहळा', 'Festive Crimson Birthday'],
    ['मोरपंख रंगतदार वाढदिवस', 'Peacock Jewel Birthday'],
    ['पुष्पगुच्छ वाढदिवस', 'Blooming Floral Birthday'],
    ['श्री गणेश आशीर्वाद वाढदिवस', 'Ganpati Grace Birthday'],
    ['मॉडर्न स्टाईल बर्थडे', 'Minimal Modern Birthday'],
    ['पेस्टल कॉन्फेटी सोहळा', 'Pastel Ribbon Birthday'],
    ['निसर्ग गार्डन पार्टी', 'Nature Garden Birthday'],
    ['रॉयल पॅलेस सेलिब्रेशन', 'Imperial Palace Birthday'],
  ],
  vastushanti: [
    ['पैठणी मंगल वास्तुशांती', 'Paithani Vastushanti'],
    ['सुवर्ण कलश वास्तुपूजन', 'Royal Gold Kalash Vastu'],
    ['लाल-सुवर्ण वास्तुकलश', 'Crimson Gold Vastu'],
    ['मोरपंख समृद्धी वास्तू', 'Peacock Prosperity Vastu'],
    ['तोरण-पुष्प वास्तुशांती', 'Marigold Toran Vastu'],
    ['श्री गणेश वास्तुमंडप', 'Ganpati Sanctum Vastu'],
    ['आधुनिक आर्किटेक्ट वास्तू', 'Minimal Modern Home'],
    ['शांत पेस्टल गृहशांती', 'Serene Pastel Vastu'],
    ['तुळशी वृंदावन वास्तुशांती', 'Tulsi Courtyard Vastu'],
    ['पेशवाई शाही वास्तुसोहळा', 'Peshwai Royal Vastu'],
  ],
  gruhapravesh: [
    ['आंब्याचे तोरण गृहप्रवेश', 'Mango Toran Gruhapravesh'],
    ['सुवर्ण द्वार गृहप्रवेश', 'Golden Arch Home Entry'],
    ['कुंकू पावले गृहप्रवेश', 'Crimson Gold Threshold'],
    ['मोरपंख नूतन वास्तू', 'Peacock Plume New Home'],
    ['फुलांचे तोरण गृहप्रवेश', 'Floral Garland Entry'],
    ['श्री गणेश द्वारपूजन', 'Ganpati Blessings Entry'],
    ['आधुनिक होमवॉर्मिंग', 'Minimal Modern Entry'],
    ['सौम्य पेस्टल नवे घर', 'Pastel Arch New Home'],
    ['निसर्ग बगीचा गृहप्रवेश', 'Garden Canopy New Home'],
    ['शाही राजप्रासाद गृहप्रवेश', 'Imperial Palace Entry'],
  ],
  satyanarayan: [
    ['पारंपारिक महापूजा कलश', 'Traditional Kalash Puja'],
    ['सुवर्ण नारायण मंदिर', 'Royal Gold Narayan'],
    ['सिंदूरी तीर्थप्रसाद', 'Crimson Gold Prasad'],
    ['मोरपंख विष्णू कृपा', 'Peacock Bhakti Puja'],
    ['तुळस-कमळ महापूजा', 'Lotus Floral Mahapuja'],
    ['श्री गणेश-नारायण पूजन', 'Ganpati Sanctum Puja'],
    ['स्वच्छ आधुनिक पूजन पत्रिका', 'Minimal Clean Puja'],
    ['शांत चंदन पेस्टल पूजा', 'Sandalwood Pastel Puja'],
    ['निसर्ग तुलसीदल महापूजा', 'Sacred Tulsi Leaf Puja'],
    ['शाही मंदिर मंडप पूजा', 'Imperial Temple Puja'],
  ],
  ganeshotsav: [
    ['मराठमोळा गणेशोत्सव', 'Traditional Ganeshotsav'],
    ['सुवर्ण सिंहासन गणराय', 'Royal Gold Sinhasan'],
    ['लालबाग सिंदूरी मोरया', 'Crimson Gold Morya'],
    ['मोरपंख मयूरेश्वर', 'Mayureshwar Peacock'],
    ['जास्वंद पुष्प गणपती', 'Hibiscus Floral Bappa'],
    ['श्री सिद्धिविनायक मंडप', 'Siddhivinayak Sanctum'],
    ['आधुनिक कलात्मक मोरया', 'Minimal Modern Bappa'],
    ['सौम्य केशर पेस्टल गणपती', 'Saffron Pastel Bappa'],
    ['दुर्वा-निसर्ग गणेशोत्सव', 'Durva Nature Bappa'],
    ['शाही पेशवाई गणराय', 'Peshwai Royal Bappa'],
  ],
  dharmik: [
    ['वारकरी अभंग सप्ताह', 'Warkari Traditional Saptah'],
    ['सुवर्ण मंदिर कीर्तन', 'Royal Temple Kirtan'],
    ['भगवा-सुवर्ण धर्मसोहळा', 'Saffron Gold Dharmik'],
    ['मोरपंख भक्तिरंग', 'Peacock Devotional'],
    ['तुळशीमाळ पुष्प कीर्तन', 'Floral Mala Kirtan'],
    ['श्री गणेश भक्तिमंडप', 'Ganpati Bhakti Sanctum'],
    ['स्वच्छ आधुनिक निमंत्रण', 'Minimal Spiritual Card'],
    ['चंदन पेस्टल प्रवचन', 'Sandal Pastel Pravachan'],
    ['निसर्ग आश्रम सत्संग', 'Nature Ashram Satsang'],
    ['शाही धर्मपीठ सोहळा', 'Imperial Temple Durbar'],
  ],
  'lagna-vadhdivas': [
    ['पारंपारिक सहजीवन सोहळा', 'Traditional Milestone'],
    ['सुवर्ण महोत्सव रौप्य-सुवर्ण', 'Royal Gold Jubilee'],
    ['लाल-सुवर्ण प्रेमबंध', 'Ruby Gold Anniversary'],
    ['मोरपंख चिरंतन साथ', 'Peacock Eternal Bond'],
    ['गुलाब पुष्प सहजीवन', 'Rose Wreath Anniversary'],
    ['श्री गणेश आशीर्वाद सोहळा', 'Ganpati Grace Milestone'],
    ['आधुनिक अभिजात सहजीवन', 'Minimal Modern Milestone'],
    ['शॅम्पेन पेस्टल आनंद', 'Champagne Pastel Jubilee'],
    ['निसर्ग बहार सहजीवन', 'Botanical Forever'],
    ['शाही महाल सुवर्ण सोहळा', 'Imperial Palace Jubilee'],
  ],
  'munj-upanayan': [
    ['वैदिक पैठणी उपनयन', 'Vedic Traditional Munj'],
    ['सुवर्ण गायत्री मुंज', 'Royal Gold Gayatri Munj'],
    ['भगवा-सुवर्ण बटू संस्कार', 'Saffron Crimson Munj'],
    ['मोरपंख विद्यारंभ मुंज', 'Peacock Vidyarambh Munj'],
    ['पुष्पमाळ उपनयन सोहळा', 'Floral Garland Munj'],
    ['श्री गणेश ब्रह्मोपदेश', 'Ganpati Sanctum Munj'],
    ['आधुनिक सुबक उपनयन', 'Minimal Modern Munj'],
    ['चंदन पेस्टल मुंज', 'Sandal Pastel Munj'],
    ['गुरुकुल निसर्ग उपनयन', 'Gurukul Nature Munj'],
    ['शाही वेदभवन मुंज', 'Imperial Vedbhavan Munj'],
  ],
  'itar-karyakram': [
    ['मराठमोळे मंगल उद्घाटन', 'Traditional Inauguration'],
    ['सुवर्ण मानपत्र निमंत्रण', 'Royal Gold Honour Card'],
    ['लाल-सुवर्ण भव्य सोहळा', 'Crimson Gold Grand Event'],
    ['मोरपंख सांस्कृतिक संध्या', 'Peacock Cultural Evening'],
    ['पुष्प स्वागतोत्सव', 'Floral Welcome Event'],
    ['श्री गणेश शुभारंभ', 'Ganpati Auspicious Launch'],
    ['आधुनिक कॉर्पोरेट निमंत्रण', 'Minimal Executive Invite'],
    ['पेस्टल स्नेहमेळावा', 'Pastel Gathering Invite'],
    ['निसर्ग सान्निध्य संमेलन', 'Nature Retreat Invite'],
    ['प्रीमियम रॉयल गाला', 'Imperial Royal Gala'],
  ],
};

/**
 * Category-tuned distinct palettes (10 palettes per category family) so Haldi feels golden-turmeric,
 * Mehendi feels rich henna-emerald, Barse/Dohale feel warm/pastel, Wedding feels regal crimson-gold, etc.
 */
interface CategoryColorTheme {
  tradPrimary: string;
  tradAccent: string;
  tradBgStart: string;
  tradBgEnd: string;
  royalDark1: string;
  royalDark2: string;
  royalGold: string;
  redPrimary: string;
  redBg: string;
  peacockBg1: string;
  peacockBg2: string;
  peacockAccent: string;
  floralBg: string;
  floralPrimary: string;
  floralAccent: string;
  ganpatiBg: string;
  ganpatiPrimary: string;
  minimalBg: string;
  minimalPrimary: string;
  minimalAccent: string;
  pastelBg1: string;
  pastelBg2: string;
  pastelPrimary: string;
  natureBg: string;
  naturePrimary: string;
  natureAccent: string;
  premiumBg1: string;
  premiumBg2: string;
  premiumGold: string;
}

const CATEGORY_THEMES: Record<InvitationCategoryId, CategoryColorTheme> = {
  'lagna-patrika': {
    tradPrimary: '#7C0A24', tradAccent: '#C58B1B', tradBgStart: '#FFF9ED', tradBgEnd: '#FDECC8',
    royalDark1: '#1A0B2E', royalDark2: '#2D1248', royalGold: '#E6B84C',
    redPrimary: '#8E0E1C', redBg: '#FFF4E8',
    peacockBg1: '#0A333A', peacockBg2: '#114B56', peacockAccent: '#E2B44F',
    floralBg: '#FFF5F6', floralPrimary: '#9D174D', floralAccent: '#D97706',
    ganpatiBg: '#FFF8EC', ganpatiPrimary: '#9A2B16',
    minimalBg: '#FAF8F5', minimalPrimary: '#1E293B', minimalAccent: '#B45309',
    pastelBg1: '#FDF2F8', pastelBg2: '#F5F3FF', pastelPrimary: '#6D28D9',
    natureBg: '#F4F9F4', naturePrimary: '#166534', natureAccent: '#B45309',
    premiumBg1: '#2B0714', premiumBg2: '#4A0E24', premiumGold: '#F0C45A',
  },
  sakharpuda: {
    tradPrimary: '#881337', tradAccent: '#D97706', tradBgStart: '#FFF8F1', tradBgEnd: '#FDE8D7',
    royalDark1: '#0F172A', royalDark2: '#1E293B', royalGold: '#E5B952',
    redPrimary: '#9F1239', redBg: '#FFF1F2',
    peacockBg1: '#0E3A4A', peacockBg2: '#164E63', peacockAccent: '#F2C14E',
    floralBg: '#FFF0F5', floralPrimary: '#BE185D', floralAccent: '#EA580C',
    ganpatiBg: '#FFF7ED', ganpatiPrimary: '#B42318',
    minimalBg: '#F8FAFC', minimalPrimary: '#0F172A', minimalAccent: '#BE185D',
    pastelBg1: '#FFF1F2', pastelBg2: '#FEF3C7', pastelPrimary: '#9D174D',
    natureBg: '#F0FDF4', naturePrimary: '#15803D', natureAccent: '#D97706',
    premiumBg1: '#1F0A24', premiumBg2: '#3B0F44', premiumGold: '#F3C969',
  },
  haldi: {
    tradPrimary: '#B45309', tradAccent: '#DC2626', tradBgStart: '#FFFBEB', tradBgEnd: '#FEF08A',
    royalDark1: '#422006', royalDark2: '#713F12', royalGold: '#FACC15',
    redPrimary: '#C2410C', redBg: '#FEF9C3',
    peacockBg1: '#114232', peacockBg2: '#1A5D46', peacockAccent: '#FACC15',
    floralBg: '#FEFCE8', floralPrimary: '#CA8A04', floralAccent: '#EA580C',
    ganpatiBg: '#FFF7D6', ganpatiPrimary: '#C2410C',
    minimalBg: '#FFFDF2', minimalPrimary: '#78350F', minimalAccent: '#EAB308',
    pastelBg1: '#FEF9C3', pastelBg2: '#FFEDD5', pastelPrimary: '#9A3412',
    natureBg: '#F7FEE7', naturePrimary: '#3F6212', natureAccent: '#CA8A04',
    premiumBg1: '#3B1D04', premiumBg2: '#633108', premiumGold: '#FDE047',
  },
  mehendi: {
    tradPrimary: '#14532D', tradAccent: '#CA8A04', tradBgStart: '#F2FBF2', tradBgEnd: '#DCFCE7',
    royalDark1: '#052E16', royalDark2: '#14532D', royalGold: '#EAB308',
    redPrimary: '#991B1B', redBg: '#ECFDF5',
    peacockBg1: '#064E3B', peacockBg2: '#0F766E', peacockAccent: '#FBBF24',
    floralBg: '#F0FDF4', floralPrimary: '#15803D', floralAccent: '#DB2777',
    ganpatiBg: '#F5FBF0', ganpatiPrimary: '#166534',
    minimalBg: '#F7FAF7', minimalPrimary: '#14532D', minimalAccent: '#D97706',
    pastelBg1: '#ECFDF5', pastelBg2: '#FEF9C3', pastelPrimary: '#065F46',
    natureBg: '#ECFCCB', naturePrimary: '#365314', natureAccent: '#B45309',
    premiumBg1: '#072A1E', premiumBg2: '#0D4A36', premiumGold: '#F5C451',
  },
  'dohale-jevan': {
    tradPrimary: '#9D174D', tradAccent: '#D97706', tradBgStart: '#FFF5F7', tradBgEnd: '#FCE7F3',
    royalDark1: '#31103F', royalDark2: '#501B63', royalGold: '#F3C669',
    redPrimary: '#BE123C', redBg: '#FFF1F2',
    peacockBg1: '#114B5F', peacockBg2: '#1A6985', peacockAccent: '#F7C948',
    floralBg: '#FDF2F8', floralPrimary: '#DB2777', floralAccent: '#16A34A',
    ganpatiBg: '#FFF7ED', ganpatiPrimary: '#9D174D',
    minimalBg: '#FDFBFA', minimalPrimary: '#831843', minimalAccent: '#EC4899',
    pastelBg1: '#FCE7F3', pastelBg2: '#E0F2FE', pastelPrimary: '#7E22CE',
    natureBg: '#F0FDF4', naturePrimary: '#166534', natureAccent: '#EC4899',
    premiumBg1: '#3B0764', premiumBg2: '#581C87', premiumGold: '#FDE68A',
  },
  'barse-namakaran': {
    tradPrimary: '#1D4ED8', tradAccent: '#D97706', tradBgStart: '#EFF6FF', tradBgEnd: '#DBEAFE',
    royalDark1: '#0C1E42', royalDark2: '#17376E', royalGold: '#F5C85B',
    redPrimary: '#B91C1C', redBg: '#FFF7ED',
    peacockBg1: '#0C4A6E', peacockBg2: '#0369A1', peacockAccent: '#FCD34D',
    floralBg: '#FFF1F2', floralPrimary: '#E11D48', floralAccent: '#F59E0B',
    ganpatiBg: '#FFFBEB', ganpatiPrimary: '#C2410C',
    minimalBg: '#F8FAFC', minimalPrimary: '#1E3A8A', minimalAccent: '#0284C7',
    pastelBg1: '#E0F2FE', pastelBg2: '#FCE7F3', pastelPrimary: '#0369A1',
    natureBg: '#ECFDF5', naturePrimary: '#047857', natureAccent: '#0284C7',
    premiumBg1: '#172554', premiumBg2: '#1E3A8A', premiumGold: '#FDE047',
  },
  vadhdivas: {
    tradPrimary: '#7E22CE', tradAccent: '#EA580C', tradBgStart: '#FAF5FF', tradBgEnd: '#F3E8FF',
    royalDark1: '#111827', royalDark2: '#1F2937', royalGold: '#FBBF24',
    redPrimary: '#DC2626', redBg: '#FFF7ED',
    peacockBg1: '#0F3D5E', peacockBg2: '#155E75', peacockAccent: '#FB923C',
    floralBg: '#FFF0F6', floralPrimary: '#DB2777', floralAccent: '#7C3AED',
    ganpatiBg: '#FFF8EB', ganpatiPrimary: '#B45309',
    minimalBg: '#FFFFFF', minimalPrimary: '#0F172A', minimalAccent: '#E11D48',
    pastelBg1: '#F5F3FF', pastelBg2: '#FFF1F2', pastelPrimary: '#6D28D9',
    natureBg: '#F0FDF4', naturePrimary: '#15803D', natureAccent: '#EA580C',
    premiumBg1: '#1E1B4B', premiumBg2: '#312E81', premiumGold: '#FACC15',
  },
  vastushanti: {
    tradPrimary: '#9A3412', tradAccent: '#CA8A04', tradBgStart: '#FFF9F0', tradBgEnd: '#FFEDD5',
    royalDark1: '#291509', royalDark2: '#4A2511', royalGold: '#EAB308',
    redPrimary: '#991B1B', redBg: '#FEF3C7',
    peacockBg1: '#0B3B3C', peacockBg2: '#134E4A', peacockAccent: '#EAB308',
    floralBg: '#FFF7ED', floralPrimary: '#C2410C', floralAccent: '#15803D',
    ganpatiBg: '#FFF6E6', ganpatiPrimary: '#9A3412',
    minimalBg: '#FAF8F5', minimalPrimary: '#431407', minimalAccent: '#B45309',
    pastelBg1: '#FFEDD5', pastelBg2: '#FEF9C3', pastelPrimary: '#7C2D12',
    natureBg: '#F2FBF0', naturePrimary: '#166534', natureAccent: '#B45309',
    premiumBg1: '#310E0E', premiumBg2: '#541A1A', premiumGold: '#F4C95D',
  },
  gruhapravesh: {
    tradPrimary: '#B45309', tradAccent: '#15803D', tradBgStart: '#FFFDF5', tradBgEnd: '#FEF3C7',
    royalDark1: '#1B2432', royalDark2: '#2C3E50', royalGold: '#E8BC54',
    redPrimary: '#A31621', redBg: '#FFF5EB',
    peacockBg1: '#0D3B4C', peacockBg2: '#145369', peacockAccent: '#F3C653',
    floralBg: '#FFF8F1', floralPrimary: '#C2410C', floralAccent: '#D97706',
    ganpatiBg: '#FFF6E9', ganpatiPrimary: '#9A2E14',
    minimalBg: '#F9FAFB', minimalPrimary: '#1F2937', minimalAccent: '#D97706',
    pastelBg1: '#FEF3C7', pastelBg2: '#ECFDF5', pastelPrimary: '#065F46',
    natureBg: '#F0FDF4', naturePrimary: '#14532D', natureAccent: '#D97706',
    premiumBg1: '#1A1A2E', premiumBg2: '#2B2B4B', premiumGold: '#F5CB5C',
  },
  satyanarayan: {
    tradPrimary: '#C2410C', tradAccent: '#D97706', tradBgStart: '#FFF9ED', tradBgEnd: '#FDE68A',
    royalDark1: '#3B1206', royalDark2: '#5E1E0B', royalGold: '#FACC15',
    redPrimary: '#991B1B', redBg: '#FFFBEB',
    peacockBg1: '#0A344D', peacockBg2: '#134E6F', peacockAccent: '#FBBF24',
    floralBg: '#FFF7ED', floralPrimary: '#EA580C', floralAccent: '#16A34A',
    ganpatiBg: '#FFF6E0', ganpatiPrimary: '#B42318',
    minimalBg: '#FFFDF7', minimalPrimary: '#7C2D12', minimalAccent: '#D97706',
    pastelBg1: '#FEF3C7', pastelBg2: '#FFEDD5', pastelPrimary: '#9A3412',
    natureBg: '#F2FBF2', naturePrimary: '#15803D', natureAccent: '#EA580C',
    premiumBg1: '#2D0C0C', premiumBg2: '#521515', premiumGold: '#F5C451',
  },
  ganeshotsav: {
    tradPrimary: '#B91C1C', tradAccent: '#EA580C', tradBgStart: '#FFF5E9', tradBgEnd: '#FED7AA',
    royalDark1: '#3D0814', royalDark2: '#661024', royalGold: '#FBBF24',
    redPrimary: '#991B1B', redBg: '#FFF1E6',
    peacockBg1: '#172554', peacockBg2: '#1E3A8A', peacockAccent: '#F97316',
    floralBg: '#FFF1F2', floralPrimary: '#BE123C', floralAccent: '#F59E0B',
    ganpatiBg: '#FFF4E0', ganpatiPrimary: '#C2410C',
    minimalBg: '#FFFAF5', minimalPrimary: '#7F1D1D', minimalAccent: '#EA580C',
    pastelBg1: '#FFEDD5', pastelBg2: '#FFE4E6', pastelPrimary: '#9A3412',
    natureBg: '#F0FDF4', naturePrimary: '#15803D', natureAccent: '#EA580C',
    premiumBg1: '#2A080C', premiumBg2: '#4F0E16', premiumGold: '#FACC15',
  },
  dharmik: {
    tradPrimary: '#C2410C', tradAccent: '#B45309', tradBgStart: '#FFF8EC', tradBgEnd: '#FDE7B7',
    royalDark1: '#3A1905', royalDark2: '#5C2909', royalGold: '#F5B841',
    redPrimary: '#9A3412', redBg: '#FFF7E8',
    peacockBg1: '#1E293B', peacockBg2: '#334155', peacockAccent: '#F59E0B',
    floralBg: '#FFFBEB', floralPrimary: '#B45309', floralAccent: '#DC2626',
    ganpatiBg: '#FFF6E5', ganpatiPrimary: '#B45309',
    minimalBg: '#FCFBF7', minimalPrimary: '#451A03', minimalAccent: '#EA580C',
    pastelBg1: '#FEF3C7', pastelBg2: '#F5F5F4', pastelPrimary: '#78350F',
    natureBg: '#F7FEE7', naturePrimary: '#365314', natureAccent: '#C2410C',
    premiumBg1: '#2E1206', premiumBg2: '#4E1F0A', premiumGold: '#F7C95C',
  },
  'lagna-vadhdivas': {
    tradPrimary: '#7F1D1D', tradAccent: '#CA8A04', tradBgStart: '#FFF8F2', tradBgEnd: '#FDE8D8',
    royalDark1: '#18181B', royalDark2: '#27272A', royalGold: '#E8C15A',
    redPrimary: '#881337', redBg: '#FFF1F2',
    peacockBg1: '#0F2E46', peacockBg2: '#17486B', peacockAccent: '#EAB308',
    floralBg: '#FFF1F5', floralPrimary: '#9F1239', floralAccent: '#D97706',
    ganpatiBg: '#FFF8EC', ganpatiPrimary: '#881337',
    minimalBg: '#FAFAFA', minimalPrimary: '#18181B', minimalAccent: '#B45309',
    pastelBg1: '#FEF2F2', pastelBg2: '#FEF9C3', pastelPrimary: '#881337',
    natureBg: '#F4F9F5', naturePrimary: '#166534', natureAccent: '#CA8A04',
    premiumBg1: '#1E0B18', premiumBg2: '#3B122E', premiumGold: '#F4CE6A',
  },
  'munj-upanayan': {
    tradPrimary: '#C2410C', tradAccent: '#D97706', tradBgStart: '#FFFBEB', tradBgEnd: '#FDE68A',
    royalDark1: '#3A1406', royalDark2: '#5E220B', royalGold: '#FACC15',
    redPrimary: '#B45309', redBg: '#FEF9C3',
    peacockBg1: '#0F3B4C', peacockBg2: '#185970', peacockAccent: '#FBBF24',
    floralBg: '#FFF7ED', floralPrimary: '#D97706', floralAccent: '#B91C1C',
    ganpatiBg: '#FFF6DE', ganpatiPrimary: '#C2410C',
    minimalBg: '#FFFCF5', minimalPrimary: '#78350F', minimalAccent: '#EA580C',
    pastelBg1: '#FEF9C3', pastelBg2: '#FFEDD5', pastelPrimary: '#92400E',
    natureBg: '#F7FEE7', naturePrimary: '#3F6212', natureAccent: '#D97706',
    premiumBg1: '#2D1006', premiumBg2: '#4F1D0C', premiumGold: '#FDE047',
  },
  'itar-karyakram': {
    tradPrimary: '#0B1F3A', tradAccent: '#EA580C', tradBgStart: '#F8FAFC', tradBgEnd: '#E2E8F0',
    royalDark1: '#0B1F3A', royalDark2: '#173866', royalGold: '#EAB308',
    redPrimary: '#991B1B', redBg: '#FFF7ED',
    peacockBg1: '#0F3B4A', peacockBg2: '#155E75', peacockAccent: '#F59E0B',
    floralBg: '#FFF5F7', floralPrimary: '#BE185D', floralAccent: '#EA580C',
    ganpatiBg: '#FFF8ED', ganpatiPrimary: '#B45309',
    minimalBg: '#FFFFFF', minimalPrimary: '#0F172A', minimalAccent: '#1D4ED8',
    pastelBg1: '#EFF6FF', pastelBg2: '#FDF2F8', pastelPrimary: '#1D4ED8',
    natureBg: '#F0FDF4', naturePrimary: '#15803D', natureAccent: '#0284C7',
    premiumBg1: '#0F172A', premiumBg2: '#1E293B', premiumGold: '#F5C451',
  },
};

function buildPaletteForStyle(
  styleId: InvitationStyleId,
  theme: CategoryColorTheme
): InvitationPalette {
  switch (styleId) {
    case 'traditional-maharashtrian':
      return {
        bgStart: theme.tradBgStart,
        bgEnd: theme.tradBgEnd,
        surface: '#FFFFFF',
        primary: theme.tradPrimary,
        secondary: theme.tradAccent,
        accent: theme.tradAccent,
        text: '#2B1612',
        mutedText: '#664B43',
        border: theme.tradAccent,
        isDark: false,
      };
    case 'royal-gold':
      return {
        bgStart: theme.royalDark1,
        bgEnd: theme.royalDark2,
        surface: 'rgba(255,255,255,0.06)',
        primary: theme.royalGold,
        secondary: '#FCE7A2',
        accent: theme.royalGold,
        text: '#FFFBF0',
        mutedText: '#E2D4B7',
        border: theme.royalGold,
        isDark: true,
      };
    case 'red-gold':
      return {
        bgStart: theme.redBg,
        bgEnd: '#FFFFFF',
        surface: '#FFFFFF',
        primary: theme.redPrimary,
        secondary: '#C58B1B',
        accent: '#D49A2A',
        text: '#2E1114',
        mutedText: '#6E474B',
        border: '#C58B1B',
        isDark: false,
      };
    case 'peacock-design':
      return {
        bgStart: theme.peacockBg1,
        bgEnd: theme.peacockBg2,
        surface: 'rgba(255,255,255,0.08)',
        primary: theme.peacockAccent,
        secondary: '#67E8F9',
        accent: theme.peacockAccent,
        text: '#F8FAFC',
        mutedText: '#CBD5E1',
        border: theme.peacockAccent,
        isDark: true,
      };
    case 'floral-design':
      return {
        bgStart: theme.floralBg,
        bgEnd: '#FFFFFF',
        surface: '#FFFFFF',
        primary: theme.floralPrimary,
        secondary: theme.floralAccent,
        accent: theme.floralAccent,
        text: '#271722',
        mutedText: '#6B4E62',
        border: theme.floralPrimary,
        isDark: false,
      };
    case 'ganpati-design':
      return {
        bgStart: theme.ganpatiBg,
        bgEnd: '#FFFFFF',
        surface: '#FFFFFF',
        primary: theme.ganpatiPrimary,
        secondary: '#D97706',
        accent: '#D97706',
        text: '#2C1810',
        mutedText: '#6E4F40',
        border: '#D97706',
        isDark: false,
      };
    case 'minimal-modern':
      return {
        bgStart: theme.minimalBg,
        bgEnd: theme.minimalBg,
        surface: '#FFFFFF',
        primary: theme.minimalPrimary,
        secondary: theme.minimalAccent,
        accent: theme.minimalAccent,
        text: '#111827',
        mutedText: '#4B5563',
        border: '#D1D5DB',
        isDark: false,
      };
    case 'pastel-elegant':
      return {
        bgStart: theme.pastelBg1,
        bgEnd: theme.pastelBg2,
        surface: 'rgba(255,255,255,0.86)',
        primary: theme.pastelPrimary,
        secondary: '#C084FC',
        accent: theme.pastelPrimary,
        text: '#1F1B2E',
        mutedText: '#5A5270',
        border: theme.pastelPrimary,
        isDark: false,
      };
    case 'nature-theme':
      return {
        bgStart: theme.natureBg,
        bgEnd: '#FFFFFF',
        surface: '#FFFFFF',
        primary: theme.naturePrimary,
        secondary: theme.natureAccent,
        accent: theme.natureAccent,
        text: '#16281A',
        mutedText: '#4A6350',
        border: theme.naturePrimary,
        isDark: false,
      };
    case 'premium-royal':
      return {
        bgStart: theme.premiumBg1,
        bgEnd: theme.premiumBg2,
        surface: 'rgba(255,255,255,0.06)',
        primary: theme.premiumGold,
        secondary: '#FDE68A',
        accent: theme.premiumGold,
        text: '#FFFDF5',
        mutedText: '#E7D7B9',
        border: theme.premiumGold,
        isDark: true,
      };
  }
}

/**
 * Generates the exact 15 categories × 10 unique templates = 150 built-in data-driven templates.
 */
function buildAllBuiltInTemplates(): InvitationTemplate[] {
  const list: InvitationTemplate[] = [];

  for (const cat of INVITATION_CATEGORIES) {
    const names = CATEGORY_TEMPLATE_NAMES[cat.id];
    const theme = CATEGORY_THEMES[cat.id];

    TEN_STYLE_ARCHITECTURES.forEach((arch, idx) => {
      const styleMeta = INVITATION_STYLES.find((s) => s.id === arch.styleId)!;
      const [nameMr, nameEn] = names[idx];
      const motif: InvitationMotifId = arch.motifOverride || cat.defaultMotif;

      list.push({
        id: `${cat.id}__${arch.styleId}`,
        categoryId: cat.id,
        nameMr,
        nameEn,
        styleId: arch.styleId,
        styleLabelMr: styleMeta.labelMr,
        styleLabelEn: styleMeta.labelEn,
        layout: arch.layout,
        borderStyle: arch.borderStyle,
        pattern: arch.pattern,
        motif,
        secondaryMotif: cat.secondaryMotif,
        fontId: arch.fontId,
        photoShape: arch.photoShape,
        palette: buildPaletteForStyle(arch.styleId, theme),
        hasToran: arch.hasToran,
        hasCornerOrnaments: arch.hasCornerOrnaments,
        hasMandalaBackdrop: arch.hasMandalaBackdrop,
        headerAlignment: arch.headerAlignment,
        isCustom: false,
      });
    });
  }

  return list;
}

export const BUILT_IN_INVITATION_TEMPLATES: InvitationTemplate[] = buildAllBuiltInTemplates();

export function getTemplatesByCategory(
  templates: InvitationTemplate[],
  categoryId: InvitationCategoryId | 'all'
): InvitationTemplate[] {
  if (categoryId === 'all') return templates;
  return templates.filter((t) => t.categoryId === categoryId);
}
