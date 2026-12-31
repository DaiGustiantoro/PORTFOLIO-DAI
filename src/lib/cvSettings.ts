import type {
  AchievementRow,
  CvFontFamily,
  CvFontSize,
  CvLanguage,
  CvSettings,
  ExperienceRow,
} from './types';

export const DEFAULT_WHATSAPP = '085726038795';
export const DEFAULT_EMAIL = 'daigustiantoro9@gmail.com';
const CV_STORAGE_KEY = 'dai_portfolio_cv_settings_v3';

export const DEFAULT_CV_SETTINGS: CvSettings = {
  full_name: '',
  headline: '',
  summary: '',
  email: '',
  phone: '',
  location: '',
  portfolio_link: '',
  font_family: 'sans',
  font_size: '10.5pt',
  language: 'id',
  show_academic_meta: false,
  show_photo: false,
  photo_url: null,
  role_pill: '',
  activities_summary: '',
  max_experiences: 4,
  max_projects: 4,
  max_certifications: 3,
  max_awards: 4,
  max_organizations: 3,
  sections: {
    summary: true,
    education: true,
    experience: true,
    projects: true,
    skills: true,
    achievements: true,
    organizations: true,
    certifications: true,
    activities: true,
    social_links: true,
  },
  selected_project_ids: null,
  selected_achievement_ids: null,
};

function asFontFamily(val: unknown): CvFontFamily {
  return val === 'serif' ? 'serif' : 'sans';
}

function asFontSize(val: unknown): CvFontSize {
  if (val === '10pt' || val === '10.5pt' || val === '11pt') return val;
  return '10.5pt';
}

function asLanguage(val: unknown): CvLanguage {
  return val === 'en' ? 'en' : 'id';
}

function asClampedInt(val: unknown, fallback: number, min: number, max: number): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function asStringArrayOrNull(val: unknown): string[] | null {
  if (val === null || val === undefined) return null;
  if (Array.isArray(val)) {
    return val.map((item) => String(item ?? '').trim()).filter(Boolean);
  }
  return null;
}

export function normalizeCvSettings(raw: unknown): CvSettings {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_CV_SETTINGS,
      sections: { ...DEFAULT_CV_SETTINGS.sections },
    };
  }
  const obj = raw as Record<string, unknown>;
  const sec = (obj.sections && typeof obj.sections === 'object'
    ? obj.sections
    : {}) as Record<string, unknown>;

  return {
    full_name: typeof obj.full_name === 'string' ? obj.full_name : '',
    headline: typeof obj.headline === 'string' ? obj.headline : '',
    summary: typeof obj.summary === 'string' ? obj.summary : '',
    email: typeof obj.email === 'string' ? obj.email : '',
    phone: typeof obj.phone === 'string' ? obj.phone : '',
    location: typeof obj.location === 'string' ? obj.location : '',
    portfolio_link: typeof obj.portfolio_link === 'string' ? obj.portfolio_link : '',
    font_family: asFontFamily(obj.font_family),
    font_size: asFontSize(obj.font_size),
    language: asLanguage(obj.language),
    show_academic_meta:
      typeof obj.show_academic_meta === 'boolean' ? obj.show_academic_meta : false,
    show_photo: typeof obj.show_photo === 'boolean' ? obj.show_photo : false,
    photo_url: typeof obj.photo_url === 'string' && obj.photo_url.trim() ? obj.photo_url.trim() : null,
    role_pill: typeof obj.role_pill === 'string' ? obj.role_pill : '',
    activities_summary: typeof obj.activities_summary === 'string' ? obj.activities_summary : '',
    max_experiences: asClampedInt(obj.max_experiences, 4, 1, 10),
    max_projects: asClampedInt(obj.max_projects, 4, 1, 10),
    max_certifications: asClampedInt(obj.max_certifications, 3, 0, 8),
    max_awards: asClampedInt(obj.max_awards, 4, 0, 8),
    max_organizations: asClampedInt(obj.max_organizations, 3, 0, 8),
    sections: {
      summary: typeof sec.summary === 'boolean' ? sec.summary : true,
      education: typeof sec.education === 'boolean' ? sec.education : true,
      experience: typeof sec.experience === 'boolean' ? sec.experience : true,
      projects: typeof sec.projects === 'boolean' ? sec.projects : true,
      skills: typeof sec.skills === 'boolean' ? sec.skills : true,
      achievements: typeof sec.achievements === 'boolean' ? sec.achievements : true,
      organizations: typeof sec.organizations === 'boolean' ? sec.organizations : true,
      certifications: typeof sec.certifications === 'boolean' ? sec.certifications : true,
      activities: typeof sec.activities === 'boolean' ? sec.activities : true,
      social_links: typeof sec.social_links === 'boolean' ? sec.social_links : true,
    },
    selected_project_ids: asStringArrayOrNull(obj.selected_project_ids),
    selected_achievement_ids: asStringArrayOrNull(obj.selected_achievement_ids),
  };
}

/**
 * Membersihkan label lama dari Supabase/config ("CV Formal", "A4", "ATS") menjadi "CV"
 * tanpa perlu menimpa baris database secara paksa.
 */
export function sanitizePublicCvLabel(raw: string | null | undefined, fallback = ''): string {
  const text = (raw || '').trim();
  if (!text) return fallback;
  return text
    .replace(/CV\s+Formal\s+Otomatis\s*\([^)]*\)/gi, 'CV')
    .replace(/Header\s+rata\s+kiri\s*[·•-]\s*/gi, '1 halaman ringkas · ')
    .replace(/CV\s+Formal\s*\(\s*A4\s*\)/gi, 'CV')
    .replace(/CV\s+Formal\s+A4/gi, 'CV')
    .replace(/\bCV\s+Formal\b/gi, 'CV')
    .replace(/\bFormal\s+CV\b/gi, 'CV')
    .replace(/\bSimpan\s+PDF\s*\/\s*Cetak\s+A4\b/gi, 'Unduh / Cetak PDF')
    .replace(/\bCetak\s+A4\b/gi, 'Cetak PDF')
    .replace(/\bFormat\s+A4\b/gi, 'Ringkas 1 halaman')
    .replace(/\bUkuran\s+A4\b/gi, '1 halaman')
    .replace(/\(\s*A4[^)]*\)/gi, '')
    .replace(/\bA4\b/gi, '')
    .replace(/\bATS-friendly\b/gi, 'ringkas')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+·\s*$/g, '')
    .trim();
}

const CERT_KEYWORDS =
  /\b(sertifikat|sertifikasi|certified|certification|bnsp|kompetensi|pelatihan|bootcamp|dicoding|coursera|udemy|google|meta|aws|microsoft|cisco|oracle|toefl|ielts|lisensi|license)\b/i;

const ORG_KEYWORDS =
  /\b(ukm|bem|himti|himpunan|organisasi|koordinator|ketua|wakil|sekretaris|bendahara|divisi|volunteer|relawan|panitia|kepanitiaan|komunitas|intermedia|pentas|karang\s+taruna|osis|pramuka)\b/i;

/**
 * Memisahkan pencapaian terpublikasi menjadi Sertifikasi (kolom kiri) dan Penghargaan/Prestasi (kolom kanan).
 */
export function splitAchievementsForCv(achievements: ReadonlyArray<AchievementRow>): {
  certifications: AchievementRow[];
  awards: AchievementRow[];
} {
  const certifications: AchievementRow[] = [];
  const awards: AchievementRow[] = [];
  for (const item of achievements) {
    const haystack = `${item.title} ${item.issuer} ${item.description}`;
    if (CERT_KEYWORDS.test(haystack)) {
      certifications.push(item);
    } else {
      awards.push(item);
    }
  }
  return { certifications, awards };
}

/**
 * Mengambil entri organisasi/komunitas/kepanitiaan dari daftar pengalaman untuk blok ORGANISASI di kolom kiri.
 */
export function extractOrganizationsForCv(
  experiences: ReadonlyArray<ExperienceRow>,
  limit = 3
): ExperienceRow[] {
  if (limit <= 0) return [];
  const matched = experiences.filter((ex) =>
    ORG_KEYWORDS.test(`${ex.role} ${ex.organization}`)
  );
  return matched.slice(0, limit);
}

/**
 * Memotong teks secara bersih per batas kata agar tidak terpotong di tengah kata.
 */
export function truncateClean(text: string | null | undefined, maxChars: number): string {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean || clean.length <= maxChars) return clean;
  const sliced = clean.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > maxChars * 0.65 ? sliced.slice(0, lastSpace) : sliced).trimEnd()}…`;
}

export function loadLocalCvSettings(): CvSettings | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(CV_STORAGE_KEY);
    if (!raw) return null;
    return normalizeCvSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalCvSettings(settings: CvSettings): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(CV_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

/**
 * Mengubah nomor WA/telepon Indonesia menjadi format wa.me internasional (mis. 6285726038795).
 */
export function toWhatsappWaMeNumber(raw?: string | null): string {
  const cleaned = String(raw || DEFAULT_WHATSAPP).replace(/[^\d]/g, '');
  if (!cleaned) return '6285726038795';
  if (cleaned.startsWith('62')) return cleaned;
  if (cleaned.startsWith('0')) return `62${cleaned.slice(1)}`;
  if (cleaned.startsWith('8')) return `62${cleaned}`;
  return cleaned;
}

export function buildWhatsappUrl(rawNumber: string | undefined | null, text?: string): string {
  const waNum = toWhatsappWaMeNumber(rawNumber);
  const base = `https://wa.me/${waNum}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function formatWhatsappDisplay(raw?: string | null): string {
  const v = String(raw || '').trim();
  return v || DEFAULT_WHATSAPP;
}

export const CV_FONT_STACKS: Record<CvFontFamily, string> = {
  sans: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  serif: "'Times New Roman', Georgia, serif",
};

export interface CvTextSizePreset {
  key: CvFontSize;
  label: string;
  fontScale: number;
  spaceScale: number;
  lineHeight: number;
  paddingMm: { y: number; x: number };
}

export const CV_TEXT_SIZE_PRESETS: Record<CvFontSize, CvTextSizePreset> = {
  '10pt': {
    key: '10pt',
    label: 'Kompak',
    fontScale: 0.9,
    spaceScale: 0.88,
    lineHeight: 1.3,
    paddingMm: { y: 7, x: 8.5 },
  },
  '10.5pt': {
    key: '10.5pt',
    label: 'Sedang',
    fontScale: 1,
    spaceScale: 1,
    lineHeight: 1.38,
    paddingMm: { y: 8, x: 9.5 },
  },
  '11pt': {
    key: '11pt',
    label: 'Lega',
    fontScale: 1.12,
    spaceScale: 1.1,
    lineHeight: 1.46,
    paddingMm: { y: 9, x: 10.5 },
  },
};

export function resolveCvTextSizePreset(size: unknown): CvTextSizePreset {
  return CV_TEXT_SIZE_PRESETS[asFontSize(size)];
}

export const CV_SHEET_HEIGHT_PX = 1122.52; // 297mm @ 96dpi
export const SAFE_PRINT_BOTTOM_BUFFER_PX = 24; // ~6.3mm ruang pengaman cetak bawah

/**
 * Menghitung faktor skala cetak ringan agar isi CV selalu utuh dalam 1 halaman
 * ketika tinggi konten asli mendekati atau sedikit melewati batas aman cetak.
 */
export function computeCvPrintFitScale(
  naturalInnerHeightPx: number,
  availableInnerHeightPx: number,
  minScale = 0.82
): number {
  if (!Number.isFinite(naturalInnerHeightPx) || !Number.isFinite(availableInnerHeightPx)) {
    return 1;
  }
  if (naturalInnerHeightPx <= 0 || availableInnerHeightPx <= 0) {
    return 1;
  }
  if (naturalInnerHeightPx <= availableInnerHeightPx) {
    return 1;
  }
  const raw = availableInnerHeightPx / naturalInnerHeightPx;
  return Math.max(minScale, Math.min(1, Number(raw.toFixed(4))));
}


