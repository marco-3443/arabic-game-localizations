import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://zggsutzcdmaixthgpih.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_PMwVPmAVEsqHr7YGrgtEGw_dCikL5op';
export const ADMIN_EMAIL = 'fortnite136we@gmail.com';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export function isAdminUser(user) {
  return Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
}
