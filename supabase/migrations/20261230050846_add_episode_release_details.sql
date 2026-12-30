ALTER TABLE public.episodes
  ADD COLUMN release_details jsonb NOT NULL DEFAULT '{}'::jsonb
  CONSTRAINT episodes_release_details_object CHECK (jsonb_typeof(release_details) = 'object');
COMMENT ON COLUMN public.episodes.release_details IS 'Private episode archive metadata including episode number, runtime, show links, published scoring, Bingo, and music. Independent of mutable movie estimates.';
