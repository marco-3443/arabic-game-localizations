-- ============================================================================
-- Site Theme Settings & Strict Admin-Only Write RLS
-- Project: zggsutzcdmaixthxgpih
-- Admin Email: fortnite136we@gmail.com
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.site_theme_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_theme_id text NOT NULL DEFAULT 'imperial-gold',
  custom_colors jsonb DEFAULT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_theme_settings
  ADD COLUMN IF NOT EXISTS custom_colors jsonb DEFAULT NULL;

INSERT INTO public.site_theme_settings (id, active_theme_id)
VALUES (1, 'imperial-gold')
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.site_theme_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "site_theme_settings_select_all"
  ON public.site_theme_settings FOR SELECT TO public USING (true);

CREATE POLICY "site_theme_settings_insert_admin_only"
  ON public.site_theme_settings FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

CREATE POLICY "site_theme_settings_update_admin_only"
  ON public.site_theme_settings FOR UPDATE TO authenticated
  USING ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');
