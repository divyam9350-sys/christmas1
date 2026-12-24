import { create } from 'zustand';
import {
  EMPTY_STORY_CONFIG,
  type MemoryRecord,
  type StoryConfigRecord,
} from '../data/contentTypes';
import { resolveBellTossThrow } from '../game/carnivalRules';
import { SPAWN_POINT, type ZoneId } from '../world/terrainMath';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'cinema-reunion'
  | 'wish-reveal';

export type RomanticShotId = 'arrival' | 'dance' | 'dip' | 'kiss' | 'embrace';
export type GraphicsQuality = 'performance' | 'balanced' | 'high';
export type EmoteTriggerMode = 'dance' | 'kiss' | 'twirl' | 'wave' | 'recoil' | 'throw';

export interface GraphicsSettings {
  quality: GraphicsQuality;
  shadows: boolean;
  bloom: boolean;
  snowIntensity: number;
}

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
}

export interface InteractionTarget {
  id: string;
  label: string;
  sublabel?: string;
  kind:
    | 'town-note'
    | 'gallery'
    | 'lake-dance'
    | 'palace-reunion'
    | 'gift'
    | 'cutout'
    | 'lantern'
    | 'bell-toss'
    | 'bell-reset'
    | 'cocoa-stall'
    | 'market-game'
    | 'golden-bell'
    | 'reindeer-pet'
    | 'firework-crate';
  memoryIndex?: number;
  marketTab?: 'match' | 'slide' | 'catch';
  posePosition?: [number, number, number];
  poseHeading?: number;
}

export interface FireworkBurstEvent {
  x: number;
  y: number;
  z: number;
  seq: number;
}

interface GameStore {
  phase: GamePhase;
  currentZone: ZoneId;
  activeShot: RomanticShotId;
  arrivalElapsed: number;
  reunionElapsed: number;
  reunionChapterLabel: string;
  reunionProgress: number;
  santaDialogueIndex: number;
  reunionCompleted: boolean;
  assetsReady: boolean;
  loadProgress: number;
  sceneBootReady: boolean;
  introVideoActive: boolean;

  // Database-backed content (Supabase + JSON fallback)
  memories: MemoryRecord[];
  storyConfig: StoryConfigRecord;
  dbLoading: boolean;

  // Gameplay & Interactive Features
  collectedBells: string[];
  lanternsReleased: number;
  reindeerPets: number;
  fireworksLaunched: number;
  fireworkBurst: FireworkBurstEvent | null;
  carnivalScore: number;
  carnivalThrowSeq: number;
  bellBroken: boolean;
  punchSignal: number;
  cutoutFlashSignal: number;
  emoteRequest: { mode: EmoteTriggerMode; seq: number } | null;
  castleDoorOpen: boolean;

  // Modals
  showGallery: boolean;
  activeGalleryIndex: number;
  showMap: boolean;
  showTownNote: boolean;
  showSettings: boolean;
  showMarketGame: boolean;
  marketGameTab: 'match' | 'slide' | 'catch';
  marketStars: number;

  // Player state & Auto-Guide
  nearbyInteraction: InteractionTarget | null;
  playerPosition: [number, number, number];
  playerHeading: number;
  teleportTarget: [number, number, number] | null;
  teleportHeading: number | null;
  autoWalkTarget: [number, number] | null;
  toastMessage: string | null;

  // Settings & Mobile
  graphics: GraphicsSettings;
  audio: AudioSettings;
  isTouchDevice: boolean;
  mobileMoveInput: { x: number; y: number };
  mobileLookDelta: { x: number; y: number };
  mobileJumpQueued: boolean;
  mobileInteractQueued: boolean;

  setPhase: (phase: GamePhase) => void;
  setAssetsReady: (ready: boolean, progress: number) => void;
  setSceneBootReady: (ready: boolean) => void;
  setIntroVideoActive: (active: boolean) => void;
  setCurrentZone: (zone: ZoneId) => void;
  setMemories: (memories: MemoryRecord[]) => void;
  setStoryConfig: (cfg: StoryConfigRecord) => void;
  setDbLoading: (v: boolean) => void;

  collectBell: (id: string) => void;
  releaseLantern: () => void;
  petReindeer: () => void;
  launchFirework: (x: number, y: number, z: number) => void;
  throwCarnivalSnowball: () => { nextScore: number; justBroke: boolean };
  addCarnivalPoint: () => void;
  resetCarnivalGame: () => void;
  triggerPunchImpact: () => void;
  triggerCutoutFlash: () => void;
  requestEmote: (mode: EmoteTriggerMode) => void;
  setCastleDoorOpen: (open: boolean) => void;

  openGallery: (index?: number) => void;
  closeGallery: () => void;
  setShowMap: (v: boolean) => void;
  setShowTownNote: (v: boolean) => void;
  setShowSettings: (v: boolean) => void;
  openMarketGame: (tab?: 'match' | 'slide' | 'catch') => void;
  closeMarketGame: () => void;
  addMarketStars: (amount: number) => void;

  setNearbyInteraction: (target: InteractionTarget | null) => void;
  setPlayerTransform: (pos: [number, number, number], heading: number) => void;
  requestTeleport: (pos: [number, number, number], heading?: number) => void;
  clearTeleport: () => void;
  setAutoWalkTarget: (target: [number, number] | null) => void;

  startPalaceReunion: () => void;
  setReunionState: (
    elapsed: number,
    shot: RomanticShotId,
    chapterLabel: string,
    progress: number,
    dialogueIndex: number,
  ) => void;
  setActiveShot: (shot: RomanticShotId) => void;
  setArrivalElapsed: (sec: number) => void;
  advanceSantaDialogue: () => void;
  openWishReveal: () => void;
  exitCinemaToWorld: () => void;

  updateGraphics: (partial: Partial<GraphicsSettings>) => void;
  updateAudio: (partial: Partial<AudioSettings>) => void;
  setIsTouchDevice: (v: boolean) => void;
  setMobileMoveInput: (x: number, y: number) => void;
  addMobileLookDelta: (dx: number, dy: number) => void;
  consumeMobileLookDelta: () => { x: number; y: number };
  queueMobileJump: () => void;
  consumeMobileJump: () => boolean;
  queueMobileInteract: () => void;
  consumeMobileInteract: () => boolean;
  showToast: (msg: string) => void;
}

function syncBodyPhase(phase: GamePhase) {
  if (typeof document !== 'undefined') {
    document.body.dataset.state = phase;
  }
}

syncBodyPhase('title');

let seqCounter = 1;
let toastTimerId: number | null = null;

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'title',
  currentZone: 'mountain-gate',
  activeShot: 'arrival',
  arrivalElapsed: 0,
  reunionElapsed: 0,
  reunionChapterLabel: '',
  reunionProgress: 0,
  santaDialogueIndex: 0,
  reunionCompleted: false,
  assetsReady: false,
  loadProgress: 0,
  sceneBootReady: false,
  introVideoActive: true,

  memories: [],
  storyConfig: EMPTY_STORY_CONFIG,
  dbLoading: true,

  collectedBells: [],
  lanternsReleased: 0,
  reindeerPets: 0,
  fireworksLaunched: 0,
  fireworkBurst: null,
  carnivalScore: 0,
  carnivalThrowSeq: 0,
  bellBroken: false,
  punchSignal: 0,
  cutoutFlashSignal: 0,
  emoteRequest: null,
  castleDoorOpen: false,

  showGallery: false,
  activeGalleryIndex: 0,
  showMap: false,
  showTownNote: false,
  showSettings: false,
  showMarketGame: false,
  marketGameTab: 'match',
  marketStars: 0,

  nearbyInteraction: null,
  playerPosition: SPAWN_POINT,
  playerHeading: Math.PI,
  teleportTarget: null,
  teleportHeading: null,
  autoWalkTarget: null,
  toastMessage: null,

  graphics: {
    quality: 'high',
    shadows: true,
    bloom: true,
    snowIntensity: 1.05,
  },
  audio: {
    muted: false,
    masterVolume: 0.72,
    musicVolume: 0.65,
    sfxVolume: 0.85,
  },
  isTouchDevice:
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0),
  mobileMoveInput: { x: 0, y: 0 },
  mobileLookDelta: { x: 0, y: 0 },
  mobileJumpQueued: false,
  mobileInteractQueued: false,

  setPhase: (phase) => {
    syncBodyPhase(phase);
    set({ phase });
  },
  setAssetsReady: (assetsReady, loadProgress) => set({ assetsReady, loadProgress }),
  setSceneBootReady: (sceneBootReady) => set({ sceneBootReady }),
  setIntroVideoActive: (introVideoActive) => set({ introVideoActive }),
  setCurrentZone: (zone) => {
    if (zone === get().currentZone) return;
    set({ currentZone: zone });
  },
  setMemories: (memories) => set({ memories }),
  setStoryConfig: (storyConfig) => set({ storyConfig }),
  setDbLoading: (dbLoading) => set({ dbLoading }),

  collectBell: (id) =>
    set((s) =>
      s.collectedBells.includes(id)
        ? s
        : { collectedBells: [...s.collectedBells, id] },
    ),
  releaseLantern: () => set((s) => ({ lanternsReleased: s.lanternsReleased + 1 })),
  petReindeer: () => set((s) => ({ reindeerPets: s.reindeerPets + 1 })),
  launchFirework: (x, y, z) =>
    set((s) => ({
      fireworksLaunched: s.fireworksLaunched + 1,
      fireworkBurst: { x, y, z, seq: ++seqCounter },
    })),
  throwCarnivalSnowball: () => {
    const s = get();
    const res = resolveBellTossThrow(s.carnivalScore, s.bellBroken);
    set({
      carnivalScore: res.nextScore,
      bellBroken: res.broken,
      carnivalThrowSeq: s.carnivalThrowSeq + 1,
    });
    return { nextScore: res.nextScore, justBroke: res.justBroke };
  },
  addCarnivalPoint: () => {
    get().throwCarnivalSnowball();
  },
  resetCarnivalGame: () =>
    set({
      carnivalScore: 0,
      bellBroken: false,
    }),
  triggerPunchImpact: () =>
    set((s) => ({
      punchSignal: s.punchSignal + 1,
      emoteRequest: { mode: 'recoil', seq: ++seqCounter },
    })),
  triggerCutoutFlash: () =>
    set((s) => ({ cutoutFlashSignal: s.cutoutFlashSignal + 1 })),
  requestEmote: (mode) =>
    set({ emoteRequest: { mode, seq: ++seqCounter } }),
  setCastleDoorOpen: (castleDoorOpen) => set({ castleDoorOpen }),

  openGallery: (index = 0) =>
    set({ showGallery: true, activeGalleryIndex: Math.max(0, index) }),
  closeGallery: () => set({ showGallery: false }),
  setShowMap: (showMap) => set({ showMap }),
  setShowTownNote: (showTownNote) => set({ showTownNote }),
  setShowSettings: (showSettings) => set({ showSettings }),
  openMarketGame: (tab = 'match') => set({ showMarketGame: true, marketGameTab: tab }),
  closeMarketGame: () => set({ showMarketGame: false }),
  addMarketStars: (amount) =>
    set((s) => ({ marketStars: s.marketStars + Math.max(0, amount) })),

  setNearbyInteraction: (nearbyInteraction) => set({ nearbyInteraction }),
  setPlayerTransform: (playerPosition, playerHeading) => set({ playerPosition, playerHeading }),
  requestTeleport: (pos, heading) =>
    set({ teleportTarget: pos, teleportHeading: heading ?? null, autoWalkTarget: null }),
  clearTeleport: () => set({ teleportTarget: null, teleportHeading: null }),
  setAutoWalkTarget: (autoWalkTarget) => set({ autoWalkTarget }),

  startPalaceReunion: () => {
    syncBodyPhase('cinema-reunion');
    set({
      phase: 'cinema-reunion',
      activeShot: 'arrival',
      arrivalElapsed: 0,
      reunionElapsed: 0,
      reunionChapterLabel: 'Chapter I · North Pole Sleigh Arrival',
      reunionProgress: 0,
      santaDialogueIndex: 0,
      autoWalkTarget: null,
      nearbyInteraction: null,
    });
  },
  setReunionState: (reunionElapsed, activeShot, reunionChapterLabel, reunionProgress, santaDialogueIndex) =>
    set({
      reunionElapsed,
      arrivalElapsed: reunionElapsed,
      activeShot,
      reunionChapterLabel,
      reunionProgress,
      santaDialogueIndex,
    }),
  setActiveShot: (activeShot) =>
    set({
      activeShot,
      ...(activeShot === 'arrival' ? { arrivalElapsed: 0, reunionElapsed: 0 } : {}),
    }),
  setArrivalElapsed: (arrivalElapsed) => set({ arrivalElapsed }),
  advanceSantaDialogue: () => set((s) => ({ santaDialogueIndex: s.santaDialogueIndex + 1 })),
  openWishReveal: () => {
    syncBodyPhase('wish-reveal');
    set({ phase: 'wish-reveal', reunionCompleted: true, reunionProgress: 1 });
  },
  exitCinemaToWorld: () => {
    syncBodyPhase('playing');
    set({
      phase: 'playing',
      activeShot: 'arrival',
      arrivalElapsed: 0,
      reunionElapsed: 0,
      reunionChapterLabel: '',
      reunionProgress: 0,
    });
  },

  updateGraphics: (partial) =>
    set((s) => {
      const next = { ...s.graphics, ...partial };
      if (partial.quality === 'performance') {
        next.shadows = false;
        next.bloom = false;
        next.snowIntensity = 0.55;
      } else if (partial.quality === 'balanced') {
        next.shadows = true;
        next.bloom = true;
        next.snowIntensity = 0.7;
      } else if (partial.quality === 'high') {
        next.shadows = true;
        next.bloom = true;
        next.snowIntensity = 1.05;
      }
      return { graphics: next };
    }),
  updateAudio: (partial) => set((s) => ({ audio: { ...s.audio, ...partial } })),
  setIsTouchDevice: (isTouchDevice) => set({ isTouchDevice }),
  setMobileMoveInput: (x, y) => set({ mobileMoveInput: { x, y } }),
  addMobileLookDelta: (dx, dy) =>
    set((s) => ({
      mobileLookDelta: {
        x: s.mobileLookDelta.x + dx,
        y: s.mobileLookDelta.y + dy,
      },
    })),
  consumeMobileLookDelta: () => {
    const d = get().mobileLookDelta;
    if (d.x !== 0 || d.y !== 0) set({ mobileLookDelta: { x: 0, y: 0 } });
    return d;
  },
  queueMobileJump: () => set({ mobileJumpQueued: true }),
  consumeMobileJump: () => {
    const q = get().mobileJumpQueued;
    if (q) set({ mobileJumpQueued: false });
    return q;
  },
  queueMobileInteract: () => set({ mobileInteractQueued: true }),
  consumeMobileInteract: () => {
    const q = get().mobileInteractQueued;
    if (q) set({ mobileInteractQueued: false });
    return q;
  },
  showToast: (msg) => {
    if (toastTimerId !== null) {
      window.clearTimeout(toastTimerId);
      toastTimerId = null;
    }
    set({ toastMessage: msg });
    toastTimerId = window.setTimeout(() => {
      toastTimerId = null;
      if (get().toastMessage === msg) set({ toastMessage: null });
    }, 3400);
  },
}));
