-- ============================================================================
-- Game Comments, 5-Circle Ratings, and Restricted Replies (RLS)
-- Project: zggsutzcdmaixthxgpih
-- Admin Email: fortnite136we@gmail.com
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.game_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text NOT NULL,
  user_name text,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (game_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.game_comment_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id uuid NOT NULL REFERENCES public.game_comments(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_email text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  reply_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_game_comments_game_id ON public.game_comments(game_id);
CREATE INDEX IF NOT EXISTS idx_game_comment_replies_comment_id ON public.game_comment_replies(comment_id);

ALTER TABLE public.game_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_comment_replies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "game_comments_select_all"
  ON public.game_comments FOR SELECT TO public USING (true);

CREATE POLICY "game_comments_insert_own"
  ON public.game_comments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "game_comments_update_owner_or_admin"
  ON public.game_comments FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com')
  WITH CHECK (auth.uid() = user_id OR (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

CREATE POLICY "game_comments_delete_owner_or_admin"
  ON public.game_comments FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');

CREATE POLICY "game_comment_replies_select_all"
  ON public.game_comment_replies FOR SELECT TO public USING (true);

CREATE POLICY "game_comment_replies_insert_owner_or_admin"
  ON public.game_comment_replies FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND (
      (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com'
      OR (
        COALESCE(is_admin, false) = false
        AND auth.uid() = (SELECT user_id FROM public.game_comments WHERE id = comment_id)
      )
    )
  );

CREATE POLICY "game_comment_replies_delete_owner_or_admin"
  ON public.game_comment_replies FOR DELETE TO authenticated
  USING (auth.uid() = sender_id OR (auth.jwt() ->> 'email') = 'fortnite136we@gmail.com');
