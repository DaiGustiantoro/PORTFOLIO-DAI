import { toWhatsappWaMeNumber } from './cvSettings';
import { safeEmailHref, safeUrl } from './supabase';

export interface BriefOptionItemLike {
  id: string;
  label: string;
  enabled?: boolean;
}

export interface WaBriefTemplateData {
  opening: string;
  bodyTemplate: string;
  closing: string;
  values: {
    nama?: string;
    brand?: string;
    kontak_balik?: string;
    judul_proyek?: string;
    layanan?: string;
    tujuan?: string;
    deliverable?: string;
    volume?: string;
    budget?: string;
    catatan_budget?: string;
    timeline?: string;
    tanggal_target?: string;
    koordinasi?: string;
    detail?: string;
    referensi?: string;
    nama_pemilik?: string;
  };
  includeBudget?: boolean;
}

/**
 * Validasi URL tautan kontak/sosmed: mendukung mailto: aman, http/https, atau path relatif.
 * Menolak protokol berbahaya seperti javascript:, data:, vbscript:.
 */
export function sanitizeSocialHref(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase().startsWith('mailto:')) {
    const emailPart = trimmed.slice(7).trim();
    return safeEmailHref(emailPart);
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return safeEmailHref(trimmed);
  }
  return safeUrl(trimmed);
}

/** Validasi URL tautan cepat footer (izinkan #anchor, /path, http/https, atau mailto:) */
export function sanitizeNavOrAnchorHref(raw: string | null | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('#') && /^#[a-zA-Z0-9_-]+$/.test(trimmed)) {
    return trimmed;
  }
  return sanitizeSocialHref(trimmed);
}

/**
 * Normalisasi nomor WhatsApp ke angka internasional (mis. 0857-2603-8795 -> 6285726038795).
 */
export function normalizeWaDigits(raw?: string | null): string {
  return toWhatsappWaMeNumber(raw);
}

/**
 * Membangun URL wa.me aman dengan nomor angka saja.
 */
export function buildCleanWhatsappHref(rawNumber: string | undefined | null, text?: string): string {
  const digits = normalizeWaDigits(rawNumber);
  const base = `https://wa.me/${digits}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}

/**
 * Mengonversi opsi lama (string[]) atau opsi baru (BriefOptionItem[]) menjadi array item valid
 * yang hanya berisi item aktif (enabled !== false) dan label tidak kosong.
 */
export function getActiveBriefOptions(
  structured?: BriefOptionItemLike[] | null,
  legacy?: string[] | null
): BriefOptionItemLike[] {
  if (Array.isArray(structured) && structured.length > 0) {
    return structured.filter((item) => item && item.enabled !== false && item.label.trim().length > 0);
  }
  if (Array.isArray(structured) && structured.length === 0 && legacy === undefined) {
    return [];
  }
  if (Array.isArray(legacy) && legacy.length > 0) {
    return legacy
      .map((label, idx) => ({ id: `legacy-${idx}`, label: String(label || '').trim(), enabled: true }))
      .filter((item) => item.label.length > 0);
  }
  return [];
}

/**
 * Menyusun pesan WhatsApp dari kalimat pembuka, template isi (dengan placeholder {{...}}),
 * dan kalimat penutup. Baris opsional bertanda `[[...]]` otomatis dihapus bila nilainya kosong.
 */
export function renderWhatsappBriefMessage(data: WaBriefTemplateData): string {
  const v = data.values;
  const includeBudget = data.includeBudget !== false;

  const map: Record<string, string> = {
    nama: (v.nama || '').trim() || '-',
    brand: (v.brand || '').trim(),
    kontak_balik: (v.kontak_balik || '').trim(),
    judul_proyek: (v.judul_proyek || '').trim() || 'Tanpa Judul',
    layanan: (v.layanan || '').trim() || '-',
    tujuan: (v.tujuan || '').trim() || '-',
    deliverable: (v.deliverable || '').trim() || '-',
    volume: (v.volume || '').trim(),
    budget: includeBudget ? ((v.budget || '').trim() || '-') : '',
    catatan_budget: includeBudget ? (v.catatan_budget || '').trim() : '',
    timeline: (v.timeline || '').trim() || '-',
    tanggal_target: (v.tanggal_target || '').trim(),
    koordinasi: (v.koordinasi || '').trim() || '-',
    detail: (v.detail || '').trim(),
    referensi: (v.referensi || '').trim(),
    nama_pemilik: (v.nama_pemilik || '').trim() || 'Portofolio',
  };

  const replacePlaceholders = (input: string) =>
    input.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => map[key] ?? '');

  // Evaluasi blok opsional per baris: baris yang diawali `?key|` hanya tampil jika `map[key]` tidak kosong
  // atau bila `!includeBudget` hapus baris yang memakai `{{budget}}`
  const processLines = (block: string): string[] => {
    const out: string[] = [];
    for (const rawLine of block.split('\n')) {
      const condMatch = rawLine.match(/^\?([a-zA-Z0-9_]+)\|(.*)$/);
      if (condMatch) {
        const [, condKey, rest] = condMatch;
        if (!map[condKey]) continue;
        out.push(replacePlaceholders(rest));
        continue;
      }
      if (!includeBudget && /\{\{\s*(budget|catatan_budget)\s*\}\}/.test(rawLine)) {
        continue;
      }
      const processed = replacePlaceholders(rawLine);
      out.push(processed);
    }
    return out;
  };

  const parts: string[] = [];
  if (data.opening.trim()) {
    parts.push(...processLines(data.opening.trim()));
  }
  if (data.bodyTemplate.trim()) {
    parts.push(...processLines(data.bodyTemplate));
  }
  if (data.closing.trim()) {
    parts.push(...processLines(data.closing.trim()));
  }

  return parts.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/**
 * Format copyright footer mendukung `{year}`, `{full_name}`, `{major}`, `{university}` (dan `{{...}}`).
 */
export function formatFooterCopyright(
  template: string,
  profile: { full_name: string; major: string; university: string },
  year: number = new Date().getFullYear()
): string {
  const safeTemplate = template?.trim() || '© {year} {full_name} — {major} · {university}.';
  return safeTemplate
    .replace(/\{\{?\s*year\s*\}?\}/gi, String(year))
    .replace(/\{\{?\s*full_name\s*\}?\}/gi, profile.full_name || '')
    .replace(/\{\{?\s*major\s*\}?\}/gi, profile.major || '')
    .replace(/\{\{?\s*university\s*\}?\}/gi, profile.university || '');
}

export const WA_TEMPLATE_PLACEHOLDERS = [
  { token: '{{judul_proyek}}', desc: 'Judul singkat proyek' },
  { token: '{{nama}}', desc: 'Nama lengkap/panggilan pengirim' },
  { token: '{{brand}}', desc: 'Brand / instansi pengirim' },
  { token: '{{kontak_balik}}', desc: 'WA / Email / IG pengirim' },
  { token: '{{layanan}}', desc: 'Layanan terpilih' },
  { token: '{{tujuan}}', desc: 'Tujuan proyek' },
  { token: '{{deliverable}}', desc: 'Output / deliverable terpilih' },
  { token: '{{volume}}', desc: 'Perkiraan jumlah/durasi' },
  { token: '{{budget}}', desc: 'Rentang anggaran' },
  { token: '{{catatan_budget}}', desc: 'Catatan budget spesifik' },
  { token: '{{timeline}}', desc: 'Target waktu / deadline' },
  { token: '{{tanggal_target}}', desc: 'Tanggal target selesai' },
  { token: '{{koordinasi}}', desc: 'Preferensi koordinasi' },
  { token: '{{detail}}', desc: 'Deskripsi detail konsep' },
  { token: '{{referensi}}', desc: 'Link referensi' },
  { token: '{{nama_pemilik}}', desc: 'Nama pemilik portofolio' },
] as const;

export const DEFAULT_WA_OPENING = '*BRIEF PROYEK BARU — {{judul_proyek}}*\n────────────────────';
export const DEFAULT_WA_BODY_TEMPLATE = [
  '*1. KEBUTUHAN & SCOPE*',
  '• Layanan: {{layanan}}',
  '• Tujuan: {{tujuan}}',
  '• Output / Deliverable: {{deliverable}}',
  '?volume|• Perkiraan Jumlah/Durasi: {{volume}}',
  '',
  '*2. BUDGET & TIMELINE*',
  '• Range Budget: {{budget}}',
  '?catatan_budget|  Catatan Budget: {{catatan_budget}}',
  '• Target Waktu: {{timeline}}',
  '?tanggal_target|  Target Tanggal: {{tanggal_target}}',
  '• Koordinasi: {{koordinasi}}',
  '',
  '*3. DETAIL & KONTAK PENGIRIM*',
  '• Nama: {{nama}}',
  '?brand|• Brand / Instansi: {{brand}}',
  '?kontak_balik|• Kontak Balik: {{kontak_balik}}',
  '• Judul Proyek: {{judul_proyek}}',
  '?detail|• Deskripsi Konsep:\n{{detail}}',
  '?referensi|• Link Referensi: {{referensi}}',
].join('\n');
export const DEFAULT_WA_CLOSING = '────────────────────\nDikirim melalui Portofolio {{nama_pemilik}}';

export const SAMPLE_WA_PREVIEW_VALUES: WaBriefTemplateData['values'] = {
  nama: 'Raka Pratama',
  brand: 'Festival Kampus Purwokerto',
  kontak_balik: '0812-3456-7890',
  judul_proyek: 'After Movie & Poster Teaser',
  layanan: 'Video Editing & Motion Graphics, Desain Grafis & Branding',
  tujuan: 'Event / Organisasi',
  deliverable: 'Video 9:16 (Reels/TikTok/Shorts), Poster / Konten Feed & Carousel',
  volume: '1 video 60 detik + 3 poster',
  budget: 'Rp 500.000 – Rp 1.500.000',
  catatan_budget: 'Fleksibel sesuai durasi',
  timeline: 'Cepat (1 minggu)',
  tanggal_target: '2026-08-20',
  koordinasi: 'Chat WA saja',
  detail: 'Nuansa dinamis, warna biru & lime, siap tayang untuk IG Reels.',
  referensi: 'https://instagram.com/',
  nama_pemilik: "Da'i Gustiantoro",
};
