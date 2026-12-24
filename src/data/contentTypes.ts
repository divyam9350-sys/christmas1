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
  const fb = FALLBACK_CONTENT.storyConfig;
  if (!raw) return fb;
  const pick = (val: string | undefined, fallback: string) =>
    typeof val === 'string' && val.trim().length > 0 ? val : fallback;
  return {
    herName: pick(raw.herName, fb.herName),
    myName: pick(raw.myName, fb.myName),
    introOpening: raw.introOpening ?? fb.introOpening,
    townNote: pick(raw.townNote, fb.townNote),
    santaLine1: pick(raw.santaLine1, fb.santaLine1),
    santaLine2: pick(raw.santaLine2, fb.santaLine2),
    santaLine3: pick(raw.santaLine3, fb.santaLine3),
    wishHeadline: pick(raw.wishHeadline, fb.wishHeadline),
    wishDescription: pick(raw.wishDescription, fb.wishDescription),
    wishPhotoUrl: pick(raw.wishPhotoUrl, fb.wishPhotoUrl),
    personalLetter: pick(raw.personalLetter, fb.personalLetter),
    closingMessage: pick(raw.closingMessage, fb.closingMessage),
  };
}

function getFallbackRotation(id: string): number | undefined {
  const match = FALLBACK_CONTENT.memories.find((m) => m.id === id);
  return typeof match?.rotationDeg === 'number' ? match.rotationDeg : undefined;
}

function sanitizeMemories(raw?: unknown): MemoryRecord[] {
  if (!Array.isArray(raw) || raw.length === 0) return FALLBACK_CONTENT.memories;
  return raw.map((item, idx) => {
    const m = (item ?? {}) as Partial<MemoryRecord>;
    const id = String(m.id ?? `memory-${idx + 1}`);
    const rotationDeg =
      typeof m.rotationDeg === 'number' ? m.rotationDeg : getFallbackRotation(id);
    return {
      id,
      title: m.title ?? '',
      dateLabel: m.dateLabel ?? '',
      caption: m.caption ?? '',
      imageUrl: m.imageUrl ?? '',
      category: (m.category as MemoryCategory) || 'our-story',
      sortOrder: typeof m.sortOrder === 'number' ? m.sortOrder : idx + 1,
      ...(typeof rotationDeg === 'number' ? { rotationDeg } : {}),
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
        ? memRows.map((r, idx) => {
            const id = String(r.id ?? `memory-${idx + 1}`);
            const rotationDeg =
              typeof r.rotation_deg === 'number' ? r.rotation_deg : getFallbackRotation(id);
            return {
              id,
              title: String(r.title ?? ''),
              dateLabel: String(r.date_label ?? ''),
              caption: String(r.caption ?? ''),
              imageUrl: String(r.image_url ?? ''),
              category: (String(r.category || 'our-story') as MemoryCategory),
              sortOrder: typeof r.sort_order === 'number' ? r.sort_order : idx + 1,
              ...(typeof rotationDeg === 'number' ? { rotationDeg } : {}),
            };
          })
        : FALLBACK_CONTENT.memories,
      storyConfig: s
        ? sanitizeStoryConfig({
            herName: String(s.her_name || ''),
            myName: String(s.my_name || ''),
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
          })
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
