import fs from 'node:fs/promises';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

interface MemoryRow {
  id: string;
  title?: string | null;
  date_label?: string | null;
  caption?: string | null;
  image_url?: string | null;
  category?: string | null;
  sort_order?: number | null;
}

interface StoryRow {
  her_name?: string | null;
  my_name?: string | null;
  intro_opening?: string | null;
  town_note?: string | null;
  santa_line_1?: string | null;
  santa_line_2?: string | null;
  santa_line_3?: string | null;
  wish_headline?: string | null;
  wish_description?: string | null;
  wish_photo_url?: string | null;
  personal_letter?: string | null;
  closing_message?: string | null;
}

interface SeedContent {
  memories: Array<{
    id: string;
    title: string;
    dateLabel: string;
    caption: string;
    imageUrl: string;
    category: string;
    sortOrder: number;
  }>;
  storyConfig: {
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
  };
}

let cachedKey = '';
let supabaseClient: SupabaseClient | null = null;

function getSupabase(): { client: SupabaseClient; canWrite: boolean } | null {
  const rawUrl =
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    '';
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  const url = rawUrl.trim();
  const key = serviceKey || anonKey;
  if (!url || !key) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
  } catch {
    return null;
  }

  const cacheSignature = `${url}::${key}`;
  if (!supabaseClient || cachedKey !== cacheSignature) {
    cachedKey = cacheSignature;
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return { client: supabaseClient, canWrite: Boolean(serviceKey) };
}

const DEFAULT_SEED: SeedContent = {
  memories: [],
  storyConfig: {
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
  },
};

async function readSeedJson(): Promise<SeedContent> {
  const candidates = [
    path.join(process.cwd(), 'src', 'data', 'christmasContent.json'),
    path.join(process.cwd(), 'christmasContent.json'),
  ];
  for (const filePath of candidates) {
    try {
      const raw = await fs.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<SeedContent>;
      return {
        memories: Array.isArray(parsed.memories) ? parsed.memories : [],
        storyConfig: {
          ...DEFAULT_SEED.storyConfig,
          ...(parsed.storyConfig ?? {}),
        },
      };
    } catch {
      // Try next path or inline fallback
    }
  }
  return DEFAULT_SEED;
}

function mapStoryRow(s: StoryRow) {
  return {
    herName: s.her_name || 'Priiiii',
    myName: s.my_name || 'Divyam',
    introOpening: s.intro_opening ?? '',
    townNote: s.town_note ?? '',
    santaLine1: s.santa_line_1 ?? '',
    santaLine2: s.santa_line_2 ?? '',
    santaLine3: s.santa_line_3 ?? '',
    wishHeadline: s.wish_headline ?? '',
    wishDescription: s.wish_description ?? '',
    wishPhotoUrl: s.wish_photo_url ?? '',
    personalLetter: s.personal_letter ?? '',
    closingMessage: s.closing_message ?? '',
  };
}

function mapMemoryRow(r: MemoryRow, idx: number) {
  return {
    id: String(r.id),
    title: r.title ?? '',
    dateLabel: r.date_label ?? '',
    caption: r.caption ?? '',
    imageUrl: r.image_url ?? '',
    category: r.category || 'our-story',
    sortOrder: typeof r.sort_order === 'number' ? r.sort_order : idx + 1,
  };
}

export async function getChristmasContent(): Promise<SeedContent> {
  const seed = await readSeedJson();
  const sb = getSupabase();
  if (!sb) {
    return seed;
  }

  try {
    const { client, canWrite } = sb;

    const [memRes, storyRes] = await Promise.all([
      client
        .from('memories')
        .select('id, title, date_label, caption, image_url, category, sort_order')
        .order('sort_order', { ascending: true })
        .limit(20),
      client
        .from('story_config')
        .select(
          'her_name, my_name, intro_opening, town_note, santa_line_1, santa_line_2, santa_line_3, wish_headline, wish_description, wish_photo_url, personal_letter, closing_message',
        )
        .eq('id', 'main')
        .maybeSingle(),
    ]);

    const memRows = !memRes.error && Array.isArray(memRes.data) ? (memRes.data as MemoryRow[]) : null;
    const storyRow = !storyRes.error && storyRes.data ? (storyRes.data as StoryRow) : null;

    if (canWrite && !storyRes.error && !storyRow && seed.storyConfig) {
      const sc = seed.storyConfig;
      await client.from('story_config').upsert({
        id: 'main',
        her_name: sc.herName,
        my_name: sc.myName,
        intro_opening: sc.introOpening,
        town_note: sc.townNote,
        santa_line_1: sc.santaLine1,
        santa_line_2: sc.santaLine2,
        santa_line_3: sc.santaLine3,
        wish_headline: sc.wishHeadline,
        wish_description: sc.wishDescription,
        wish_photo_url: sc.wishPhotoUrl,
        personal_letter: sc.personalLetter,
        closing_message: sc.closingMessage,
      });
    }

    if (canWrite && !memRes.error && (!memRows || memRows.length === 0) && seed.memories.length > 0) {
      await client.from('memories').upsert(
        seed.memories.map((m) => ({
          id: m.id,
          title: m.title,
          date_label: m.dateLabel,
          caption: m.caption,
          image_url: m.imageUrl,
          category: m.category,
          sort_order: m.sortOrder,
        })),
      );
    }

    return {
      memories: memRows && memRows.length > 0 ? memRows.map(mapMemoryRow) : seed.memories,
      storyConfig: storyRow ? mapStoryRow(storyRow) : seed.storyConfig,
    };
  } catch {
    return seed;
  }
}

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const payload = await getChristmasContent();
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(payload));
  } catch {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(DEFAULT_SEED));
  }
}
