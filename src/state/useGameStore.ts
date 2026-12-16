import { create } from 'zustand';
import { christmasConfig, type MemoryItemConfig, type QuestDiscoveryConfig } from '../config/christmasConfig';
import type { ZoneId } from '../world/terrainMath';

export type GamePhase =
  | 'loading'
  | 'intro-dark'
  | 'intro-flyover'
  | 'intro-title'
  | 'playing'
  | 'memory-focus'
  | 'sky-arrival'
  | 'santa-dialogue'
  | 'romantic-scene'
  | 'wish-reveal';

export type RomanticSceneId = 'dance' | 'kiss' | 'embrace' | 'sleigh-ride';
export type PlayerEmoteId = 'none' | 'dance' | 'twirl' | 'wave' | 'kiss';

export type GraphicsQuality = 'ultra' | 'high' | 'medium';

export interface GraphicsSettings {
  quality: GraphicsQuality;
  shadows: boolean;
  bloom: boolean;
  depthOfField: boolean;
  snowIntensity: number; // 0.3 .. 1.5
  weatherMode: 'gentle-snow' | 'blizzard-aurora' | 'starlit-calm';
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
  kind: 'quest' | 'portal' | 'memory' | 'door' | 'santa' | 'gift';
  position: [number, number, number];
}

interface GameStore {
  phase: GamePhase;
  realm: 'overworld' | 'memory-universe';
  currentZone: ZoneId;
  discoveredZones: ZoneId[];
  collectedQuestIds: string[];
  viewedMemoryIds: string[];
  activeQuestModal: QuestDiscoveryConfig | null;
  activeMemory: MemoryItemConfig | null;
  nearbyInteraction: InteractionTarget | null;
  santaDialogueIndex: number;
  skyArrivalDone: boolean;
  skyArrivalProgress: number;
  activeRomanticScene: RomanticSceneId | null;
  playerEmote: PlayerEmoteId;
  workshopDoorOpen: boolean;
  castleGateOpen: boolean;
  wishOpened: boolean;
  showSettings: boolean;
  showQuestLog: boolean;
  showMap: boolean;
  playerPosition: [number, number, number];
  playerHeading: number;
  teleportTarget: [number, number, number] | null;
  teleportHeading: number | null;
  graphics: GraphicsSettings;
  audio: AudioSettings;
  isTouchDevice: boolean;
  mobileMoveInput: { x: number; y: number };
  mobileLookDelta: { x: number; y: number };
  mobileJumpQueued: boolean;
  mobileInteractQueued: boolean;
  toastMessage: string | null;

  setPhase: (phase: GamePhase) => void;
  setRealm: (realm: 'overworld' | 'memory-universe') => void;
  setCurrentZone: (zone: ZoneId) => void;
  setPlayerTransform: (pos: [number, number, number], heading: number) => void;
  requestTeleport: (pos: [number, number, number], heading?: number) => void;
  clearTeleport: () => void;
  setNearbyInteraction: (target: InteractionTarget | null) => void;
  collectQuest: (questId: string) => void;
  closeQuestModal: () => void;
  openMemory: (memory: MemoryItemConfig) => void;
  closeMemory: () => void;
  toggleWorkshopDoor: () => void;
  openCastleGate: () => void;
  startSantaDialogue: () => void;
  advanceSantaDialogue: () => void;
  startSkyArrivalCutscene: () => void;
  setSkyArrivalProgress: (p: number) => void;
  finishSkyArrivalCutscene: () => void;
  startRomanticScene: (scene: RomanticSceneId) => void;
  stopRomanticScene: () => void;
  setPlayerEmote: (emote: PlayerEmoteId) => void;
  openChristmasWish: () => void;
  setShowSettings: (v: boolean) => void;
  setShowQuestLog: (v: boolean) => void;
  setShowMap: (v: boolean) => void;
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

const detectDefaultQuality = (): GraphicsQuality => {
  if (typeof window === 'undefined') return 'high';
  const isSmallScreen = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency || 4;
  if (isSmallScreen || cores <= 4) return 'medium';
  if (cores >= 8 && window.devicePixelRatio <= 2) return 'ultra';
  return 'high';
};

const defaultQuality = detectDefaultQuality();

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'intro-dark',
  realm: 'overworld',
  currentZone: 'village',
  discoveredZones: ['village'],
  collectedQuestIds: [],
  viewedMemoryIds: [],
  activeQuestModal: null,
  activeMemory: null,
  nearbyInteraction: null,
  santaDialogueIndex: 0,
  skyArrivalDone: false,
  skyArrivalProgress: 0,
  activeRomanticScene: null,
  playerEmote: 'none',
  workshopDoorOpen: false,
  castleGateOpen: false,
  wishOpened: false,
  showSettings: false,
  showQuestLog: false,
  showMap: false,
  playerPosition: [0, 0, 12],
  playerHeading: Math.PI,
  teleportTarget: null,
  teleportHeading: null,
  graphics: {
    quality: defaultQuality,
    shadows: true,
    bloom: true,
    depthOfField: defaultQuality === 'ultra',
    snowIntensity: defaultQuality === 'medium' ? 0.65 : 1.0,
    weatherMode: 'gentle-snow',
  },
  audio: {
    muted: false,
    masterVolume: 0.72,
    musicVolume: 0.68,
    sfxVolume: 0.85,
  },
  isTouchDevice:
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0),
  mobileMoveInput: { x: 0, y: 0 },
  mobileLookDelta: { x: 0, y: 0 },
  mobileJumpQueued: false,
  mobileInteractQueued: false,
  toastMessage: null,

  setPhase: (phase) => set({ phase }),
  setRealm: (realm) => {
    const target: [number, number, number] =
      realm === 'memory-universe' ? [0, 0.2, 4] : [44, 2.3, -29];
    const heading = Math.PI;
    set({
      realm,
      currentZone: realm === 'memory-universe' ? 'memory-universe' : 'castle',
      teleportTarget: target,
      teleportHeading: heading,
      nearbyInteraction: null,
    });
  },
  setCurrentZone: (zone) => {
    const { currentZone, discoveredZones } = get();
    if (zone === currentZone) return;
    const isNew = !discoveredZones.includes(zone);
    set({
      currentZone: zone,
      discoveredZones: isNew ? [...discoveredZones, zone] : discoveredZones,
    });
    if (isNew) {
      const labels: Record<ZoneId, string> = {
        village: 'Christmas Village',
        cave: 'Hidden Crystal Ice Cave',
        castle: 'Magical Christmas Castle',
        workshop: "Santa's Workshop",
        lake: 'Frozen Starlight Lake',
        summit: 'Mountain Summit Sanctuary',
        forest: 'Whispering Pine Forest',
        'memory-universe': 'The Memory Universe',
      };
      get().showToast(`Discovered: ${labels[zone]}`);
    }
  },
  setPlayerTransform: (pos, heading) => set({ playerPosition: pos, playerHeading: heading }),
  requestTeleport: (pos, heading) => set({ teleportTarget: pos, teleportHeading: heading ?? null }),
  clearTeleport: () => set({ teleportTarget: null, teleportHeading: null }),
  setNearbyInteraction: (target) => set({ nearbyInteraction: target }),

  collectQuest: (questId) => {
    const quest = christmasConfig.quests.find((q) => q.id === questId);
    if (!quest) return;
    const prev = get().collectedQuestIds;
    const collectedQuestIds = prev.includes(questId) ? prev : [...prev, questId];
    const castleGateOpen =
      get().castleGateOpen || questId === 'quest-key-cave';
    set({
      collectedQuestIds,
      activeQuestModal: quest,
      castleGateOpen,
    });
  },
  closeQuestModal: () => set({ activeQuestModal: null }),

  openMemory: (memory) => {
    const prev = get().viewedMemoryIds;
    set({
      activeMemory: memory,
      phase: 'memory-focus',
      viewedMemoryIds: prev.includes(memory.id) ? prev : [...prev, memory.id],
    });
  },
  closeMemory: () => set({ activeMemory: null, phase: 'playing' }),

  toggleWorkshopDoor: () => set((s) => ({ workshopDoorOpen: !s.workshopDoorOpen })),
  openCastleGate: () => set({ castleGateOpen: true }),

  startSantaDialogue: () => set({ phase: 'santa-dialogue', santaDialogueIndex: 0, activeRomanticScene: null }),
  advanceSantaDialogue: () => {
    const idx = get().santaDialogueIndex;
    const total = christmasConfig.santaConfig.dialogueLines.length;
    if (idx + 1 < total) {
      set({ santaDialogueIndex: idx + 1 });
    }
  },
  startSkyArrivalCutscene: () =>
    set({
      phase: 'sky-arrival',
      skyArrivalProgress: 0,
      activeRomanticScene: null,
      nearbyInteraction: null,
    }),
  setSkyArrivalProgress: (skyArrivalProgress) => set({ skyArrivalProgress }),
  finishSkyArrivalCutscene: () =>
    set({
      skyArrivalDone: true,
      skyArrivalProgress: 1,
      phase: 'santa-dialogue',
      santaDialogueIndex: 0,
    }),
  startRomanticScene: (scene) =>
    set({
      phase: 'romantic-scene',
      activeRomanticScene: scene,
      playerEmote: 'none',
    }),
  stopRomanticScene: () =>
    set({
      phase: 'playing',
      activeRomanticScene: null,
    }),
  setPlayerEmote: (playerEmote) => set({ playerEmote }),
  openChristmasWish: () => {
    const prev = get().collectedQuestIds;
    const collectedQuestIds = prev.includes('quest-gift-summit')
      ? prev
      : [...prev, 'quest-gift-summit'];
    set({
      phase: 'wish-reveal',
      wishOpened: true,
      collectedQuestIds,
    });
  },

  setShowSettings: (showSettings) => set({ showSettings }),
  setShowQuestLog: (showQuestLog) => set({ showQuestLog }),
  setShowMap: (showMap) => set({ showMap }),
  updateGraphics: (partial) =>
    set((s) => {
      const next = { ...s.graphics, ...partial };
      if (partial.quality) {
        if (partial.quality === 'ultra') {
          next.shadows = true;
          next.bloom = true;
          next.depthOfField = true;
          next.snowIntensity = 1.15;
        } else if (partial.quality === 'high') {
          next.shadows = true;
          next.bloom = true;
          next.depthOfField = false;
          next.snowIntensity = 1.0;
        } else {
          next.shadows = false;
          next.bloom = true;
          next.depthOfField = false;
          next.snowIntensity = 0.55;
        }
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
    if (d.x !== 0 || d.y !== 0) {
      set({ mobileLookDelta: { x: 0, y: 0 } });
    }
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
    set({ toastMessage: msg });
    setTimeout(() => {
      if (get().toastMessage === msg) {
        set({ toastMessage: null });
      }
    }, 3600);
  },
}));
