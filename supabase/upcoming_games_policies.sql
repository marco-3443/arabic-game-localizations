CREATE TABLE IF NOT EXISTS public.upcoming_games (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  steam_app_id text NOT NULL UNIQUE,
  steam_url text NOT NULL,
  title text NOT NULL,
  cover_url text NOT NULL,
  library_cover_url text,
  status_badge text NOT NULL DEFAULT 'قريباً للتعريب',
  developer_note text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.upcoming_games ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS upcoming_games_select_all ON public.upcoming_games;
CREATE POLICY upcoming_games_select_all
  ON public.upcoming_games
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS upcoming_games_insert_admin ON public.upcoming_games;
CREATE POLICY upcoming_games_insert_admin
  ON public.upcoming_games
  FOR INSERT
  WITH CHECK ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

DROP POLICY IF EXISTS upcoming_games_update_admin ON public.upcoming_games;
CREATE POLICY upcoming_games_update_admin
  ON public.upcoming_games
  FOR UPDATE
  USING ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

DROP POLICY IF EXISTS upcoming_games_delete_admin ON public.upcoming_games;
CREATE POLICY upcoming_games_delete_admin
  ON public.upcoming_games
  FOR DELETE
  USING ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

CREATE OR REPLACE FUNCTION public.prevent_upcoming_game_reports()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.upcoming_games ug
    WHERE ug.steam_app_id = NEW.game_id
       OR ('upcoming-' || ug.steam_app_id) = NEW.game_id
  ) THEN
    RAISE EXCEPTION 'التبليغ مغلق للألعاب القادمة حتى صدور أول نسخة للتعريب';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_upcoming_game_reports ON public.reports;
CREATE TRIGGER trg_prevent_upcoming_game_reports
  BEFORE INSERT ON public.reports
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_upcoming_game_reports();
