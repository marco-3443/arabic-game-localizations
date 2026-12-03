import { createClient } from '@supabase/supabase-js';
import { initShield, shieldIsAdminEmail } from '../security/shield.js';

export const SUPABASE_URL = 'https://zggsutzcdmaixthxgpih.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_PMwVPmAVEsqHr7YGrgtEGw_dCikL5op';
export const ADMIN_EMAIL = 'fortnite136we@gmail.com';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
void initShield();

export function isAdminUser(user) {
  return Boolean(user?.email && shieldIsAdminEmail(user.email));
}
