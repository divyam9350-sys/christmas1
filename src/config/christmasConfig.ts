import type { ZoneId } from '../world/terrainMath';

export interface StoryStopConfig {
  id: ZoneId;
  chapter: number;
  title: string;
  subtitle: string;
  position: [number, number];
  heading: number;
}

export const STORY_STOPS: StoryStopConfig[] = [
  {
    id: 'mountain-gate',
    chapter: 1,
    title: 'Snowfall Mountain Gate',
    subtitle: 'Begin your lantern stroll through the winter photo cutouts',
    position: [0, 125],
    heading: Math.PI,
  },
  {
    id: 'christmas-town',
    chapter: 2,
    title: 'Christmas Town',
    subtitle: 'Cozy log cabins, festive cutouts, fireplace & Town Tree',
    position: [0, 12],
    heading: Math.PI,
  },
  {
    id: 'frozen-lake',
    chapter: 2,
    title: 'Starlight Ice Carnival',
    subtitle: 'Skating rink, Bell-Breaking Game, Sky Lanterns & Market Plaza',
    position: [72, 48],
    heading: -Math.PI / 2,
  },
  {
    id: 'warm-cabin',
    chapter: 3,
    title: 'Memory Gallery Castle',
    subtitle: 'Floating 360° Polaroid carousel inside the Starlight Rotunda',
    position: [-85, -75],
    heading: Math.PI,
  },
  {
    id: 'grand-palace',
    chapter: 4,
    title: 'Grand Christmas Palace',
    subtitle: 'Santa Divyam’s sleigh arrival, kiss, waltz & gift finale',
    position: [0, -142],
    heading: Math.PI,
  },
];

export const ZONE_LABELS: Record<ZoneId, string> = {
  'mountain-gate': 'Snowfall Mountain Gate',
  'christmas-town': 'Christmas Town',
  'pine-forest': 'Enchanted Pine Forest',
  'frozen-lake': 'Starlight Ice Carnival',
  'warm-cabin': 'Memory Gallery Castle',
  'grand-palace': 'Grand Christmas Palace',
};

export interface GoldenBellSpec {
  id: string;
  position: [number, number];
  label: string;
}

export const GOLDEN_BELLS: GoldenBellSpec[] = [
  { id: 'bell-gate', position: [3.6, 102], label: 'Gatehouse Bell' },
  { id: 'bell-town', position: [5.5, -5], label: 'Town Square Bell' },
  { id: 'bell-carnival', position: [96, 56], label: 'Carnival Rink Bell' },
  { id: 'bell-forest', position: [-62, -12], label: 'Pine Forest Bell' },
  { id: 'bell-castle', position: [-85, -95], label: 'Memory Castle Bell' },
  { id: 'bell-palace', position: [-7.5, -146], label: 'Grand Palace Bell' },
];

export const christmasConfig = {
  herName: 'Priiiii',
  myName: 'Divyam',
  playerAppearance: {
    coatColor: '#a6142c',
    furTrimColor: '#faf5ed',
    scarfColor: '#e0aa3e',
    hairColor: '#24140e',
    skinTone: '#eec1a4',
    bootColor: '#241512',
    hatColor: '#a6142c',
  },
  santaConfig: {
    coatColor: '#ad142a',
  },
  audio: {
    introMusicUrl: undefined as string | undefined,
    villageMusicUrl: undefined as string | undefined,
    memoryMusicUrl: undefined as string | undefined,
    finaleMusicUrl: undefined as string | undefined,
  },
};
