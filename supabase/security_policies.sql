-- ============================================================================
-- Supabase Security Policies (RLS) for arabic-game-localizations
-- Admin Email: fortnite136we@gmail.com
-- ============================================================================

-- 1. Enable Row Level Security on tables
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.report_messages ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 2. Policies for public.reports
-- ============================================================================
DROP POLICY IF EXISTS "reports_insert_own" ON public.reports;
CREATE POLICY "reports_insert_own"
  ON public.reports
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "reports_select_own_or_admin" ON public.reports;
CREATE POLICY "reports_select_own_or_admin"
  ON public.reports
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com'
  );

DROP POLICY IF EXISTS "reports_update_admin_only" ON public.reports;
CREATE POLICY "reports_update_admin_only"
  ON public.reports
  FOR UPDATE
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com')
  WITH CHECK ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

DROP POLICY IF EXISTS "reports_delete_admin_only" ON public.reports;
CREATE POLICY "reports_delete_admin_only"
  ON public.reports
  FOR DELETE
  TO authenticated
  USING ((auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

-- ============================================================================
-- 3. Policies for public.report_messages
-- ============================================================================
DROP POLICY IF EXISTS "report_messages_select_owner_or_admin" ON public.report_messages;
CREATE POLICY "report_messages_select_owner_or_admin"
  ON public.report_messages
  FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com'
    OR EXISTS (
      SELECT 1
      FROM public.reports r
      WHERE r.id = report_id
        AND r.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "report_messages_insert_owner_or_admin" ON public.report_messages;
CREATE POLICY "report_messages_insert_owner_or_admin"
  ON public.report_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      (
        (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com'
      )
      OR (
        COALESCE(is_admin, false) = false
        AND EXISTS (
          SELECT 1
          FROM public.reports r
          WHERE r.id = report_id
            AND r.user_id = auth.uid()
        )
      )
    )
  );

-- ============================================================================
-- 4. Storage Bucket Hardening & Policies (report-images)
-- ============================================================================
UPDATE storage.buckets
SET
  file_size_limit = 5242880, -- 5 MB max
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp']
WHERE id = 'report-images';

DROP POLICY IF EXISTS "report_images_public_read" ON storage.objects;
CREATE POLICY "report_images_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'report-images');

DROP POLICY IF EXISTS "report_images_authenticated_insert_safe" ON storage.objects;
CREATE POLICY "report_images_authenticated_insert_safe"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'report-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
    AND lower(storage.extension(name)) IN ('png', 'jpg', 'jpeg', 'webp')
  );

DROP POLICY IF EXISTS "report_images_delete_owner_or_admin" ON storage.objects;
CREATE POLICY "report_images_delete_owner_or_admin"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'report-images'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com'
    )
  );
