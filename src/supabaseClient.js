import { createClient } from '@supabase/supabase-js';
import { initSecurityWasm, wasmIsAdminEmail } from './securityWasm.js';

export const SUPABASE_URL = 'https://zggsutzcdmaixthxgpih.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_PMwVPmAVEsqHr7YGrgtEGw_dCikL5op';

export const ADMIN_EMAIL = 'fortnite136we@gmail.com';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
void initSecurityWasm();

export function isAdminUser(user) {
  return Boolean(user?.email && wasmIsAdminEmail(user.email));
}
