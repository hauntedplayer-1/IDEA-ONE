import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL || 'https://gzspdvnszjjtyxigglpb.supabase.co';
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_WD30JjyP1XpFWE-xkdr-rg_32AoGXv0';

export const supabase = createClient(url, publishableKey, {
  auth: { flowType: 'pkce' },
});
