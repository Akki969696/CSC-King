import bgCrimsonWave from '../assets/images/wedding_bg_crimson_wave_1797337287232.jpg';
import bgEmeraldPeacock from '../assets/images/wedding_bg_emerald_peacock_1797336065832.jpg';
import bgHaldiBanana from '../assets/images/wedding_bg_haldi_banana_1797337284969.jpg';
import bgLotusGanesh from '../assets/images/wedding_bg_lotus_ganesh_1797337288199.jpg';
import bgRosegoldFloral from '../assets/images/wedding_bg_rosegold_floral_1797337261112.jpg';
import bgRoyalWave from '../assets/images/wedding_bg_royal_wave_1797336065338.jpg';
import bgSaffronGanesh from '../assets/images/wedding_bg_saffron_ganesh_1797336064012.jpg';
import bgTempleBells from '../assets/images/wedding_bg_temple_bells_1797337287675.jpg';

export type BiodataArtworkKey =
  | 'rosegold-pastel-floral'
  | 'haldi-banana-leaf'
  | 'temple-bells-shehnai'
  | 'emerald-peacock-floral'
  | 'royal-blue-saffron-wave'
  | 'crimson-gold-wave'
  | 'saffron-seated-ganesh'
  | 'pink-lotus-ganesh';

export const BIODATA_WEDDING_ARTWORK: Record<BiodataArtworkKey, string> = {
  'rosegold-pastel-floral': bgRosegoldFloral,
  'haldi-banana-leaf': bgHaldiBanana,
  'temple-bells-shehnai': bgTempleBells,
  'emerald-peacock-floral': bgEmeraldPeacock,
  'royal-blue-saffron-wave': bgRoyalWave,
  'crimson-gold-wave': bgCrimsonWave,
  'saffron-seated-ganesh': bgSaffronGanesh,
  'pink-lotus-ganesh': bgLotusGanesh,
};

export function resolveBiodataArtwork(artworkKey?: string): string | undefined {
  if (!artworkKey) return undefined;
  return BIODATA_WEDDING_ARTWORK[artworkKey as BiodataArtworkKey];
}
