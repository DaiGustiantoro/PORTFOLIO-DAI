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
    keperluan?: string;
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
 * Normalisasi label publik lama dari Supabase (tanpa overwrite DB) agar tidak lagi
 * menampilkan teks "Brief Proyek" / "Buat Brief Proyek" di UI pengunjung.
 */
export function sanitizePublicContactCopy(raw: string | null | undefined, fallback = ''): string {
  const text = (raw || '').trim();
  if (!text) return fallback;
  return text
    .replace(/\bbuat\s+brief\s+proyek\b/gi, 'Hubungi Aku')
    .replace(/\bisi\s+brief\s+proyek\b/gi, 'Hubungi Aku')
    .replace(/\bmulai\s+brief\s+proyek\b/gi, 'Hubungi Aku')
    .replace(/\bmulai\s+brief\b/gi, 'Hubungi Aku')
    .replace(/\bbrief\s+proyek\s+baru\b/gi, 'HUBUNGI AKU')
    .replace(/\bbrief\s+proyek\b/gi, 'Hubungi Aku')
    .replace(/\bsalin\s+brief\b/gi, 'Salin Pesan')
    .replace(/\bbrief\s+siap,\s*langsung\s+eksekusi\b/gi, 'Konsep siap, langsung eksekusi')
    .replace(/\bSaya\b/g, 'Aku')
    .replace(/\bsaya\b/g, 'aku')
    .replace(/\bAnda\b/g, 'kamu')
    .replace(/\banda\b/g, 'kamu');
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
 * dan kalimat penutup. Baris opsional bertanda `?key|...` otomatis dihapus bila nilainya kosong.
 */
export function renderWhatsappBriefMessage(data: WaBriefTemplateData): string {
  const v = data.values;
  const includeBudget = data.includeBudget !== false;

  const map: Record<string, string> = {
    keperluan: (v.keperluan || '').trim(),
    nama: (v.nama || '').trim() || '-',
    brand: (v.brand || '').trim(),
    kontak_balik: (v.kontak_balik || '').trim(),
    judul_proyek: (v.judul_proyek || '').trim(),
    layanan: (v.layanan || '').trim(),
    tujuan: (v.tujuan || '').trim(),
    deliverable: (v.deliverable || '').trim(),
    volume: (v.volume || '').trim(),
    budget: includeBudget ? (v.budget || '').trim() : '',
    catatan_budget: includeBudget ? (v.catatan_budget || '').trim() : '',
    timeline: (v.timeline || '').trim(),
    tanggal_target: (v.tanggal_target || '').trim(),
    koordinasi: (v.koordinasi || '').trim(),
    detail: (v.detail || '').trim(),
    referensi: (v.referensi || '').trim(),
    nama_pemilik: (v.nama_pemilik || '').trim() || 'Portofolio',
  };

  const replacePlaceholders = (input: string) =>
    input.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key: string) => map[key] ?? '');

  // Evaluasi blok opsional per baris:
  // - baris `?key|...` hanya tampil jika `map[key]` tidak kosong
  // - bila `!includeBudget`, hapus baris yang memakai `{{budget}}` atau `{{catatan_budget}}`
  // - bila sebuah baris mengandung placeholder nilai yang kosong (selain `nama`/`nama_pemilik`),
  //   hapus baris tersebut jika hanya berupa `• Label: {{placeholder}}` kosong agar tidak ada label menggantung.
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
      const singlePlaceholderMatch = rawLine.match(/^\s*[•*-]\s*[^:]+:\s*\{\{\s*([a-zA-Z0-9_]+)\s*\}\}\s*$/);
      if (singlePlaceholderMatch && !map[singlePlaceholderMatch[1]]) {
        continue;
      }
      const processed = replacePlaceholders(rawLine);
      out.push(processed);
    }
    return out;
  };

  const safeOpening = data.opening.trim()
    ? sanitizePublicContactCopy(data.opening.trim())
    : '';
  const hasTitle = Boolean(map.judul_proyek);
  const openingSource = hasTitle
    ? safeOpening
    : safeOpening
        .replace(/\s*[—-]\s*\{\{\s*judul_proyek\s*\}\}/g, '')
        .replace(/\{\{\s*judul_proyek\s*\}\}/g, map.keperluan || 'Pesan Baru');

  const openingLines = openingSource ? processLines(openingSource) : [];
  let bodyLines = data.bodyTemplate.trim()
    ? processLines(sanitizePublicContactCopy(data.bodyTemplate))
    : [];

  // Pastikan Keperluan selalu ikut di pesan meskipun template lama di Supabase belum memuat {{keperluan}}
  const templateHasKeperluan = /\{\{\s*keperluan\s*\}\}/.test(
    `${data.opening}\n${data.bodyTemplate}\n${data.closing}`
  );
  if (map.keperluan && !templateHasKeperluan) {
    bodyLines = [`• Keperluan: ${map.keperluan}`, ...bodyLines];
  }

  // Hapus header bagian seperti "*2. BUDGET & TIMELINE*" jika tepat sesudahnya kosong/header lain
  const cleanedBody: string[] = [];
  for (let i = 0; i < bodyLines.length; i += 1) {
    const line = bodyLines[i];
    if (/^\*\d+\./.test(line.trim())) {
      let hasContent = false;
      for (let j = i + 1; j < bodyLines.length; j += 1) {
        const nextLine = bodyLines[j].trim();
        if (!nextLine) continue;
        if (/^\*\d+\./.test(nextLine)) break;
        hasContent = true;
        break;
      }
      if (!hasContent) continue;
    }
    cleanedBody.push(line);
  }

  const closingLines = data.closing.trim()
    ? processLines(sanitizePublicContactCopy(data.closing.trim()))
    : [];

  const parts: string[] = [...openingLines, ...cleanedBody, ...closingLines];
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
  { token: '{{keperluan}}', desc: 'Keperluan utama pengirim' },
  { token: '{{judul_proyek}}', desc: 'Judul singkat proyek / topik' },
  { token: '{{nama}}', desc: 'Nama lengkap/panggilan pengirim' },
  { token: '{{brand}}', desc: 'Asal instansi / tim / brand' },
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

export const DEFAULT_WA_OPENING = '*HUBUNGI AKU — {{judul_proyek}}*\n────────────────────';
export const DEFAULT_WA_BODY_TEMPLATE = [
  '*1. KEBUTUHAN & SCOPE*',
  '?keperluan|• Keperluan: {{keperluan}}',
  '?layanan|• Layanan: {{layanan}}',
  '?tujuan|• Tujuan: {{tujuan}}',
  '?deliverable|• Output / Deliverable: {{deliverable}}',
  '?volume|• Perkiraan Jumlah/Durasi: {{volume}}',
  '',
  '*2. BUDGET & TIMELINE*',
  '?budget|• Range Budget: {{budget}}',
  '?catatan_budget|  Catatan Budget: {{catatan_budget}}',
  '?timeline|• Target Waktu: {{timeline}}',
  '?tanggal_target|  Target Tanggal: {{tanggal_target}}',
  '?koordinasi|• Koordinasi: {{koordinasi}}',
  '',
  '*3. DETAIL & KONTAK PENGIRIM*',
  '• Nama: {{nama}}',
  '?brand|• Asal Instansi / Tim: {{brand}}',
  '?kontak_balik|• Kontak Balik: {{kontak_balik}}',
  '?judul_proyek|• Judul / Topik: {{judul_proyek}}',
  '?detail|• Cerita / Deskripsi:\n{{detail}}',
  '?referensi|• Link Referensi: {{referensi}}',
].join('\n');
export const DEFAULT_WA_CLOSING = '────────────────────\nDikirim lewat Portofolio {{nama_pemilik}}';

export const SAMPLE_WA_PREVIEW_VALUES: WaBriefTemplateData['values'] = {
  keperluan: 'Proyek Freelance',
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

export const KEPERLUAN_OPTIONS = [
  'Proyek Freelance',
  'Kolaborasi Kreatif / Lomba',
  'Kesempatan Magang',
  'Diskusi Umum / Kenalan',
] as const;

export type KeperluanOption = (typeof KEPERLUAN_OPTIONS)[number];

export interface CasualWhatsappMessageInput {
  name: string;
  org?: string;
  keperluan: string;
  message: string;
}

/**
 * Menyusun pesan WhatsApp ramah berbahasa Indonesia santai ("aku" / "kamu").
 * Bila `org` (asal instansi / tim) kosong atau hanya spasi, kata "dari " tidak disertakan.
 */
export function buildCasualWhatsappMessage({
  name,
  org,
  keperluan,
  message,
}: CasualWhatsappMessageInput): string {
  const cleanName = name.trim() || '[nama kamu]';
  const cleanOrg = (org || '').trim();
  const cleanKeperluan = keperluan.trim() || KEPERLUAN_OPTIONS[0];
  const rawMessage = message.trim();
  const normalizedMessage = rawMessage
    ? rawMessage.replace(/[.!?]+$/g, '')
    : '[cerita singkat kamu]';

  const intro = cleanOrg
    ? `Halo Da'i! Aku ${cleanName} dari ${cleanOrg}.`
    : `Halo Da'i! Aku ${cleanName}.`;

  return `${intro} Mau ngobrol soal ${cleanKeperluan}: ${normalizedMessage}. Kapan nih enak buat diskusi?`;
}

export interface FullContactMessageInput {
  keperluan: string;
  isFreelance: boolean;
  opening: string;
  bodyTemplate: string;
  closing: string;
  includeBudget: boolean;
  values: WaBriefTemplateData['values'];
}

/**
 * Susun pesan WhatsApp lengkap untuk form Hubungi Aku:
 * - Selalu menyertakan `Keperluan`.
 * - Jika `isFreelance`, memakai struktur lengkap 3 bagian (Scope, Budget & Timeline, Detail & Kontak)
 *   dan tetap menghapus baris opsional yang kosong tanpa label menggantung.
 * - Jika non-freelance (Kolaborasi / Magang / Diskusi), format tetap santai, ramah, dan ikut
 *   menampilkan field opsional apa pun yang diisi pengguna (tanpa memaksa field budget).
 */
export function buildFullContactWhatsappMessage({
  keperluan,
  isFreelance,
  opening,
  bodyTemplate,
  closing,
  includeBudget,
  values,
}: FullContactMessageInput): string {
  const mergedValues: WaBriefTemplateData['values'] = {
    ...values,
    keperluan: (keperluan || '').trim() || KEPERLUAN_OPTIONS[0],
  };

  if (isFreelance) {
    return renderWhatsappBriefMessage({
      opening: opening || DEFAULT_WA_OPENING,
      bodyTemplate: bodyTemplate || DEFAULT_WA_BODY_TEMPLATE,
      closing: closing || DEFAULT_WA_CLOSING,
      includeBudget,
      values: mergedValues,
    });
  }

  const cleanName = (mergedValues.nama || '').trim() || '[nama kamu]';
  const cleanOrg = (mergedValues.brand || '').trim();
  const cleanDetail = (mergedValues.detail || '').trim();
  const cleanOwner = (mergedValues.nama_pemilik || '').trim() || "Da'i";

  const intro = cleanOrg
    ? `Halo ${cleanOwner}! Aku ${cleanName} dari ${cleanOrg}.`
    : `Halo ${cleanOwner}! Aku ${cleanName}.`;

  const lines: string[] = [
    intro,
    `Mau ngobrol soal *${mergedValues.keperluan}*.`,
  ];

  if (mergedValues.judul_proyek?.trim()) {
    lines.push(`• Topik: ${mergedValues.judul_proyek.trim()}`);
  }
  if (cleanDetail) {
    lines.push(`• Pesan:\n${cleanDetail}`);
  }
  if (mergedValues.layanan?.trim()) {
    lines.push(`• Bidang / Layanan: ${mergedValues.layanan.trim()}`);
  }
  if (mergedValues.tujuan?.trim()) {
    lines.push(`• Tujuan: ${mergedValues.tujuan.trim()}`);
  }
  if (mergedValues.deliverable?.trim()) {
    lines.push(`• Output / Deliverable: ${mergedValues.deliverable.trim()}`);
  }
  if (mergedValues.volume?.trim()) {
    lines.push(`• Perkiraan Jumlah/Durasi: ${mergedValues.volume.trim()}`);
  }
  if (includeBudget && mergedValues.budget?.trim()) {
    lines.push(`• Estimasi Budget: ${mergedValues.budget.trim()}`);
  }
  if (includeBudget && mergedValues.catatan_budget?.trim()) {
    lines.push(`  Catatan Budget: ${mergedValues.catatan_budget.trim()}`);
  }
  if (mergedValues.timeline?.trim()) {
    lines.push(`• Target Waktu: ${mergedValues.timeline.trim()}`);
  }
  if (mergedValues.tanggal_target?.trim()) {
    lines.push(`  Target Tanggal: ${mergedValues.tanggal_target.trim()}`);
  }
  if (mergedValues.koordinasi?.trim()) {
    lines.push(`• Koordinasi: ${mergedValues.koordinasi.trim()}`);
  }
  if (mergedValues.kontak_balik?.trim()) {
    lines.push(`• Kontak Balik: ${mergedValues.kontak_balik.trim()}`);
  }
  if (mergedValues.referensi?.trim()) {
    lines.push(`• Link Referensi: ${mergedValues.referensi.trim()}`);
  }

  lines.push('', 'Kapan nih enak buat diskusi? Terima kasih ya!');
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

const DEFAULT_EMAIL_URL_MAX_LENGTH = 1900;
const TRUNCATED_EMAIL_SUFFIX =
  '\n\n...(pesan dipotong otomatis karena terlalu panjang — kamu bisa pakai tombol Salin Pesan untuk teks lengkapnya)';

function fitEncodedBody(prefix: string, body: string, maxUrlLength: number): string {
  const cleanBody = body.trim();
  if (!cleanBody) return '';

  const fullCandidate = `${prefix}&body=${encodeURIComponent(cleanBody)}`;
  if (fullCandidate.length <= maxUrlLength) {
    return `&body=${encodeURIComponent(cleanBody)}`;
  }

  const chars = Array.from(cleanBody);
  const suffixEncoded = encodeURIComponent(TRUNCATED_EMAIL_SUFFIX);
  const baseWithSuffix = `${prefix}&body=${suffixEncoded}`;
  if (baseWithSuffix.length > maxUrlLength) {
    return '';
  }

  // Binary search berdasarkan code point agar tidak memotong surrogate pair emoji atau escape %XX
  let lo = 0;
  let hi = chars.length;
  let best = '';
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const slice = chars.slice(0, mid).join('').trimEnd();
    const candidate = `${prefix}&body=${encodeURIComponent(slice + TRUNCATED_EMAIL_SUFFIX)}`;
    if (candidate.length <= maxUrlLength) {
      best = encodeURIComponent(slice + TRUNCATED_EMAIL_SUFFIX);
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return best ? `&body=${best}` : '';
}

function buildEmailQueryParams(
  prefix: string,
  subject?: string,
  body?: string,
  maxUrlLength = DEFAULT_EMAIL_URL_MAX_LENGTH
): string {
  const cleanSubject = (subject || '').trim();
  const subjectParam = cleanSubject ? `&su=${encodeURIComponent(cleanSubject)}` : '';
  const withSubject = `${prefix}${subjectParam}`;
  if (withSubject.length >= maxUrlLength) {
    return subjectParam;
  }
  return `${subjectParam}${fitEncodedBody(withSubject, body || '', maxUrlLength)}`;
}

/**
 * Membangun URL Gmail Web Compose aman:
 * https://mail.google.com/mail/?view=cm&fs=1&to=...&su=...&body=...
 */
export function buildGmailComposeHref(
  to: string | null | undefined,
  subject?: string,
  body?: string,
  maxUrlLength = DEFAULT_EMAIL_URL_MAX_LENGTH
): string {
  const cleanTo = (to || '').trim();
  if (!cleanTo || !safeEmailHref(cleanTo)) return '';

  const base = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cleanTo)}`;
  return `${base}${buildEmailQueryParams(base, subject, body, maxUrlLength)}`;
}

/**
 * Membangun URL mailto: aman dengan subject & body ter-encode dan batas panjang URL.
 */
export function buildMailtoHref(
  to: string | null | undefined,
  subject?: string,
  body?: string,
  maxUrlLength = DEFAULT_EMAIL_URL_MAX_LENGTH
): string {
  const cleanTo = (to || '').trim();
  if (!cleanTo || !safeEmailHref(cleanTo)) return '';

  const base = `mailto:${encodeURIComponent(cleanTo)}`;
  const cleanSubject = (subject || '').trim();
  const cleanBody = (body || '').trim();
  if (!cleanSubject && !cleanBody) return base;

  const params: string[] = [];
  if (cleanSubject) {
    params.push(`subject=${encodeURIComponent(cleanSubject)}`);
  }
  const prefix = params.length > 0 ? `${base}?${params.join('&')}` : base;
  if (cleanBody) {
    const fitted = fitEncodedBody(prefix, cleanBody, maxUrlLength);
    if (fitted) {
      const bodyParam = fitted.slice(1); // hapus '&' di depan
      params.push(bodyParam);
    }
  }
  return params.length > 0 ? `${base}?${params.join('&')}` : base;
}

/**
 * Deteksi sederhana perangkat mobile (HP/tablet) agar desktop memakai Gmail Web Compose
 * dan mobile tetap membuka aplikasi email bawaan lewat mailto:.
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) {
    return true;
  }
  return false;
}

