-- Operation Christmas · Supabase Database Schema & Seed
-- Run this once in your Supabase Dashboard -> SQL Editor (safe to re-run anytime)

CREATE TABLE IF NOT EXISTS public.memories (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL DEFAULT '',
  date_label TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'our-story',
  sort_order INTEGER NOT NULL DEFAULT 1,
  rotation_deg INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Upgrade existing installations cleanly
ALTER TABLE public.memories
  ADD COLUMN IF NOT EXISTS rotation_deg INTEGER NOT NULL DEFAULT 0;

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

INSERT INTO public.story_config (
  id, her_name, my_name, intro_opening, town_note,
  santa_line_1, santa_line_2, santa_line_3,
  wish_headline, wish_description, wish_photo_url,
  personal_letter, closing_message
)
VALUES (
  'main',
  'Priiiii',
  'Divyam',
  '',
  'bby ye na ek town hai jo mene sirf apke liye bnaya hai yaha jitne bhi log rhete hai sabko apko god ki tarha dekhte hai just like mai apko apni goddess ki tarha dekhta hu meri januuuuuuuuuuuu 😘💋',
  'Merry Christmas meri jaanu! Aaj main aapka Santa banke aaya hoon — sirf aaj ke liye nahi, hamesha ke liye. ❤️',
  'Ek dance mere saath, my goddess? Poora town aapko poojta hai, aur mera dil sirf aapke liye dhadakta hai. ✨',
  'Jo bhi wish karni hai maang lo — aapki har khushi meri zimmedari hai. I love you so much, januuuuu! 😘',
  'Your Forever Santa & Every Wish Come True',
  'Meri jaanu, mera sabse bada gift sirf aapki smile hai — aaj se hamesha tak, aapki har ek wish poori karna mera vaada hai. No matter where life takes us, I am always right beside you. ❤️',
  '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__6__fc794518.jpeg',
  'Happy Christmas meri jaanu ye letter apse sabse jada pyaar krne vale bnde ki taraf se hai aj mai apka santa hu apko mujhse jo bhi wish krni hai ap kr sakte ho mai sab puri krunga and mai apka santa sirf aj ke liye nhi hu but hamesha ke liye hu mai hamesha apki khushi ke liye sab kuch krunga and hamesha apko khush rakhunga mai bs apse aj ek chiz bolna chahta hu ke mai hamesha apke sath hu no matter ap kahi bhi chle jao I loveeeeeeeeeee youuuuuuuuuuuuuuuuuu soooooooooooooo soooooooooooo sooooooooooooooooooo muchhhhhhhhhhhhhhhh januuuuuuuuuuuuuuuuu ❤️😘😘😘😘',
  'Forever & always yours, your Santa — Your Lover 😘❤️'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.memories (id, title, date_label, caption, image_url, category, sort_order, rotation_deg)
VALUES
  ('memory-01', 'Roses & That Smile', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__6__fc794518.jpeg', 'favorite-moments', 1, 0),
  ('memory-02', 'Playful Wink', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__7__eb909794.jpeg', 'favorite-moments', 2, -90),
  ('memory-03', 'Bouquet of Crimson Roses', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__8__9913c606.jpeg', 'our-story', 3, -90),
  ('memory-04', 'Wrapped in Red Roses', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__9__df017bbf.jpeg', 'our-story', 4, 0),
  ('memory-05', 'Crimson Glow', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__10__f6c35850.jpeg', 'favorite-moments', 5, 0),
  ('memory-06', 'My Favorite Eyes', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__11__80722329.jpeg', 'favorite-moments', 6, 0),
  ('memory-07', 'Silly Little Moment', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM_e1ba1590.jpeg', 'dates', 7, 0),
  ('memory-08', 'Soft Pink Golden Hour', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__1__32102207.jpeg', 'dates', 8, 0),
  ('memory-09', 'Pretty in Glasses', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__2__3752b7df.jpeg', 'favorite-moments', 9, 0),
  ('memory-10', 'Double the Cuteness', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__3__a609563c.jpeg', 'favorite-moments', 10, 0),
  ('memory-11', 'Cafe Date & Lilies', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__4__ec1ca0e8.jpeg', 'dates', 11, 0),
  ('memory-12', 'Timeless & Traditional', '', '', '/assets/aistudio/WhatsApp_Image_2026-12-23_at_11.50.45_AM__5__19504176.jpeg', 'our-story', 12, -90)
ON CONFLICT (id) DO NOTHING;
