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
  rotationDeg?: number;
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
      ...(typeof m.rotationDeg === 'number' ? { rotationDeg: m.rotationDeg } : {}),
    };
  });
}

async function loadFromPublicSupabaseEnv(): Promise<ChristmasContentPayload | null> {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const url = env?.VITE_SUPABASE_URL?.trim().replace(/\/$/, '');
  const key = env?.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) return null;

  try {
    const headers = { apikey: key, Authorization: `Bearer ${key}` };
    const [memRes, storyRes] = await Promise.all([
      fetch(`${url}/rest/v1/memories?select=id,title,date_label,caption,image_url,category,sort_order&order=sort_order.asc&limit=20`, { headers }),
      fetch(`${url}/rest/v1/story_config?id=eq.main&select=her_name,my_name,intro_opening,town_note,santa_line_1,santa_line_2,santa_line_3,wish_headline,wish_description,wish_photo_url,personal_letter,closing_message&limit=1`, { headers }),
    ]);
    if (!memRes.ok && !storyRes.ok) return null;

    const memRows = memRes.ok ? ((await memRes.json()) as Array<Record<string, unknown>>) : [];
    const storyRows = storyRes.ok ? ((await storyRes.json()) as Array<Record<string, unknown>>) : [];
    const s = storyRows[0];

    return {
      memories: Array.isArray(memRows) && memRows.length > 0
        ? memRows.map((r, idx) => ({
            id: String(r.id ?? `memory-${idx + 1}`),
            title: String(r.title ?? ''),
            dateLabel: String(r.date_label ?? ''),
            caption: String(r.caption ?? ''),
            imageUrl: String(r.image_url ?? ''),
            category: (String(r.category || 'our-story') as MemoryCategory),
            sortOrder: typeof r.sort_order === 'number' ? r.sort_order : idx + 1,
          }))
        : FALLBACK_CONTENT.memories,
      storyConfig: s
        ? {
            herName: String(s.her_name || EMPTY_STORY_CONFIG.herName),
            myName: String(s.my_name || EMPTY_STORY_CONFIG.myName),
            introOpening: String(s.intro_opening ?? ''),
            townNote: String(s.town_note ?? ''),
            santaLine1: String(s.santa_line_1 ?? ''),
            santaLine2: String(s.santa_line_2 ?? ''),
            santaLine3: String(s.santa_line_3 ?? ''),
            wishHeadline: String(s.wish_headline ?? ''),
            wishDescription: String(s.wish_description ?? ''),
            wishPhotoUrl: String(s.wish_photo_url ?? ''),
            personalLetter: String(s.personal_letter ?? ''),
            closingMessage: String(s.closing_message ?? ''),
          }
        : FALLBACK_CONTENT.storyConfig,
    };
  } catch {
    return null;
  }
}

export async function loadChristmasContent(): Promise<ChristmasContentPayload> {
  try {
    const res = await fetch('/api/content', { cache: 'no-store' });
    if (res.ok) {
      const json = (await res.json()) as Partial<ChristmasContentPayload>;
      return {
        memories: sanitizeMemories(json.memories),
        storyConfig: sanitizeStoryConfig(json.storyConfig),
      };
    }
  } catch {
    // Fall through to public Supabase REST or bundled fallback JSON
  }

  const publicSb = await loadFromPublicSupabaseEnv();
  if (publicSb) return publicSb;

  return FALLBACK_CONTENT;
}
