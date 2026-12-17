import seedData from './christmasContent.json';

export type MemoryCategory = 'our-story' | 'favorite-moments' | 'dates' | 'letters';

export interface MemoryRecord {
  id: string;
  title: string;
  dateLabel: string;
  caption: string;
  imageUrl: string;
  category: MemoryCategory;
  sortOrder: number;
}

export interface StoryConfigRecord {
  herName: string;
  myName: string;
  introOpening: string;
  townNote: string;
  santaLine1: string;
  santaLine2: string;
  santaLine3: string;
  wishHeadline: string;
  wishDescription: string;
  wishPhotoUrl: string;
  personalLetter: string;
  closingMessage: string;
}

export interface ChristmasContentPayload {
  memories: MemoryRecord[];
  storyConfig: StoryConfigRecord;
}

export const EMPTY_STORY_CONFIG: StoryConfigRecord = {
  herName: 'Priiiii',
  myName: 'Divyam',
  introOpening: '',
  townNote: '',
  santaLine1: '',
  santaLine2: '',
  santaLine3: '',
  wishHeadline: '',
  wishDescription: '',
  wishPhotoUrl: '',
  personalLetter: '',
  closingMessage: '',
};

export const FALLBACK_CONTENT: ChristmasContentPayload = {
  memories: (seedData.memories ?? []) as MemoryRecord[],
  storyConfig: {
    ...EMPTY_STORY_CONFIG,
    ...seedData.storyConfig,
  },
};

function sanitizeStoryConfig(raw?: Partial<StoryConfigRecord> | null): StoryConfigRecord {
  if (!raw) return FALLBACK_CONTENT.storyConfig;
  return {
    herName: raw.herName || EMPTY_STORY_CONFIG.herName,
    myName: raw.myName || EMPTY_STORY_CONFIG.myName,
    introOpening: raw.introOpening ?? '',
    townNote: raw.townNote ?? '',
    santaLine1: raw.santaLine1 ?? '',
    santaLine2: raw.santaLine2 ?? '',
    santaLine3: raw.santaLine3 ?? '',
    wishHeadline: raw.wishHeadline ?? '',
    wishDescription: raw.wishDescription ?? '',
    wishPhotoUrl: raw.wishPhotoUrl ?? '',
    personalLetter: raw.personalLetter ?? '',
    closingMessage: raw.closingMessage ?? '',
  };
}

function sanitizeMemories(raw?: unknown): MemoryRecord[] {
  if (!Array.isArray(raw)) return FALLBACK_CONTENT.memories;
  return raw.map((item, idx) => {
    const m = (item ?? {}) as Partial<MemoryRecord>;
    return {
      id: String(m.id ?? `memory-${idx + 1}`),
      title: m.title ?? '',
      dateLabel: m.dateLabel ?? '',
      caption: m.caption ?? '',
      imageUrl: m.imageUrl ?? '',
      category: (m.category as MemoryCategory) || 'our-story',
      sortOrder: typeof m.sortOrder === 'number' ? m.sortOrder : idx + 1,
    };
  });
}

export async function loadChristmasContent(): Promise<ChristmasContentPayload> {
  try {
    const res = await fetch('/api/content', { cache: 'no-store' });
    if (!res.ok) return FALLBACK_CONTENT;
    const json = (await res.json()) as Partial<ChristmasContentPayload>;
    return {
      memories: sanitizeMemories(json.memories),
      storyConfig: sanitizeStoryConfig(json.storyConfig),
    };
  } catch {
    return FALLBACK_CONTENT;
  }
}
