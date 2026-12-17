-- Operation Christmas · Supabase Database Schema
-- Run this once in your Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS public.memories (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'our-story',
  sort_order INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.story_config (
  id TEXT PRIMARY KEY,
  her_name TEXT NOT NULL DEFAULT 'Priiiii',
  my_name TEXT NOT NULL DEFAULT 'Divyam',
  intro_opening TEXT NOT NULL DEFAULT '',
  town_note TEXT NOT NULL DEFAULT '',
  santa_line_1 TEXT NOT NULL DEFAULT '',
  santa_line_2 TEXT NOT NULL DEFAULT '',
  santa_line_3 TEXT NOT NULL DEFAULT '',
  wish_headline TEXT NOT NULL DEFAULT '',
  wish_description TEXT NOT NULL DEFAULT '',
  wish_photo_url TEXT NOT NULL DEFAULT '',
  personal_letter TEXT NOT NULL DEFAULT '',
  closing_message TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_config ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'memories' AND policyname = 'Public read memories'
  ) THEN
    CREATE POLICY "Public read memories" ON public.memories FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'story_config' AND policyname = 'Public read story_config'
  ) THEN
    CREATE POLICY "Public read story_config" ON public.story_config FOR SELECT USING (true);
  END IF;
END $$;

INSERT INTO public.story_config (id, her_name, my_name)
VALUES ('main', 'Priiiii', 'Divyam')
ON CONFLICT (id) DO NOTHING;
