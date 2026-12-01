import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL = 'https://zggsutzcdmaixthxgpih.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpnZ3N1dHpjZG1haXh0aHhncGloIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwOTg3NjcsImV4cCI6MjExMTY3NDc2N30.xznGSc8swilUXKgSfK27c_rnforJfybHcphB79jANt8';

export const ADMIN_EMAIL = 'fortnite136we@gmail.com';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export function isAdminUser(user) {
  return Boolean(user?.email && user.email.toLowerCase() === ADMIN_EMAIL);
}
