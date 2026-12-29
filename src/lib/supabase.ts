import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from './supabaseConfig';

/** Satu instance client Supabase terpusat untuk seluruh aplikasi */
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/** Validasi URL agar hanya mengizinkan protokol aman (http/https atau path relatif) */
export function safeUrl(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

/** Validasi URL email (mailto:) dengan aman */
export function safeEmailHref(email: string | null | undefined): string {
  if (!email) return '';
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return '';
  return `mailto:${trimmed}`;
}

export function isValidImageFile(file: File): { ok: true } | { ok: false; message: string } {
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowed.includes(file.type)) {
    return { ok: false, message: 'Format gambar harus JPG, PNG, WebP, atau GIF.' };
  }
  const maxBytes = 5 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { ok: false, message: 'Ukuran gambar maksimal 5 MB.' };
  }
  return { ok: true };
}
