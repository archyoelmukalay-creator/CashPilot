import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export let supabase = null;

if (supabaseUrl && supabaseAnonKey && supabaseUrl !== 'https://your-project-id.supabase.co') {
  try {
    supabase = createClient(supabaseUrl, supabaseAnonKey);
  } catch (e) {
    console.error('Failed to initialize Supabase client:', e);
  }
} else {
  console.warn(
    'Supabase configuration missing or placeholder. CashPilot is running in offline/local-first mode.\n' +
    'To connect your cloud database, copy .env.example to .env and fill in your actual credentials.'
  );
}

/**
 * Helper to check if database/auth cloud connection is active.
 * @returns {boolean}
 */
export function isCloudConnected() {
  return supabase !== null;
}
