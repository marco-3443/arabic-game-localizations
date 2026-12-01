-- ============================================================================
-- Game Suggestions & Steam Store Verification + Voting (RLS)
-- Project: zggsutzcdmaixthxgpih
-- Admin Email: fortnite136we@gmail.com
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.game_suggestions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  steam_app_id text NOT NULL UNIQUE,
  game_title text NOT NULL,
  steam_url text NOT NULL,
  header_image text,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'قيد المراجعة',
  admin_note text,
  votes_count int NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.suggestion_votes (
  suggestion_id uuid NOT NULL REFERENCES public.game_suggestions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (suggestion_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_game_suggestions_votes ON public.game_suggestions(votes_count DESC, created_at DESC);

ALTER TABLE public.game_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suggestion_votes ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.handle_new_suggestion_vote()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.suggestion_votes (suggestion_id, user_id)
  VALUES (NEW.id, NEW.user_id)
  ON CONFLICT (suggestion_id, user_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.sync_suggestion_votes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  target_id uuid;
BEGIN
  target_id := COALESCE(NEW.suggestion_id, OLD.suggestion_id);
  UPDATE public.game_suggestions
  SET votes_count = (
    SELECT COUNT(*)::int
    FROM public.suggestion_votes
    WHERE suggestion_id = target_id
  )
  WHERE id = target_id;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_auto_vote_on_suggestion
  AFTER INSERT ON public.game_suggestions
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_suggestion_vote();

CREATE TRIGGER trg_sync_suggestion_votes
  AFTER INSERT OR DELETE ON public.suggestion_votes
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_suggestion_votes_count();

CREATE POLICY "game_suggestions_select_all"
  ON public.game_suggestions FOR SELECT TO public USING (true);

CREATE POLICY "game_suggestions_insert_own_steam"
  ON public.game_suggestions FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND steam_url LIKE 'https://store.steampowered.com/app/%'
  );

CREATE POLICY "game_suggestions_update_admin_only"
  ON public.game_suggestions FOR UPDATE TO authenticated
  USING ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

CREATE POLICY "game_suggestions_delete_owner_or_admin"
  ON public.game_suggestions FOR DELETE TO authenticated
  USING (
    (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com'
    OR (auth.uid() = user_id AND status = 'قيد المراجعة')
  );

CREATE POLICY "suggestion_votes_select_all"
  ON public.suggestion_votes FOR SELECT TO public USING (true);

CREATE POLICY "suggestion_votes_insert_own"
  ON public.suggestion_votes FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "suggestion_votes_delete_own"
  ON public.suggestion_votes FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
