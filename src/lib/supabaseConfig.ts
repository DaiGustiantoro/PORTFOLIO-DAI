/**
 * Konfigurasi publik Supabase (hanya menggunakan publishable / anon key).
 * Nilai environment variable (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
 * akan selalu diprioritaskan jika tersedia.
 * JANGAN PERNAH menaruh service_role key di file client-side ini.
 */
const RAW_FALLBACK_URL = 'https://ccpzltaafbvqkmjgkqrd.supabase.co/rest/v1/';
const FALLBACK_ANON_KEY = 'sb_publishable_OcZjzyG1ImkSqsFnJ4ExMw_8vIQc3N4';

/** Hapus akhiran /rest/v1/ agar kompatibel dengan @supabase/supabase-js */
export function normalizeSupabaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/rest\/v1\/?$/i, '')
    .replace(/\/+$/, '');
}

const envUrl = (import.meta.env as Record<string, string | undefined> | undefined)?.VITE_SUPABASE_URL;
const envKey = (import.meta.env as Record<string, string | undefined> | undefined)?.VITE_SUPABASE_ANON_KEY;

export const SUPABASE_URL = normalizeSupabaseUrl(
  envUrl && envUrl.trim() ? envUrl : RAW_FALLBACK_URL
);

export const SUPABASE_ANON_KEY =
  envKey && envKey.trim() ? envKey.trim() : FALLBACK_ANON_KEY;

export const MEDIA_BUCKET = 'portfolio-media';
