import type { CvFontFamily, CvFontSize, CvLanguage, CvSettings } from './types';

export const DEFAULT_WHATSAPP = '085726038795';
export const DEFAULT_EMAIL = 'daigustiantoro9@gmail.com';
const CV_STORAGE_KEY = 'dai_portfolio_cv_settings_v1';

export const DEFAULT_CV_SETTINGS: CvSettings = {
  full_name: '',
  headline: '',
  summary: '',
  email: '',
  phone: '',
  location: '',
  portfolio_link: '',
  font_family: 'serif',
  font_size: '10.5pt',
  language: 'id',
  show_academic_meta: true,
  show_photo: false,
  sections: {
    summary: true,
    education: true,
    experience: true,
    projects: true,
    skills: true,
    achievements: true,
  },
  selected_project_ids: null,
  selected_achievement_ids: null,
};

function asFontFamily(val: unknown): CvFontFamily {
  return val === 'sans' ? 'sans' : 'serif';
}

function asFontSize(val: unknown): CvFontSize {
  if (val === '10pt' || val === '10.5pt' || val === '11pt') return val;
  return '10.5pt';
}

function asLanguage(val: unknown): CvLanguage {
  return val === 'en' ? 'en' : 'id';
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
      typeof obj.show_academic_meta === 'boolean' ? obj.show_academic_meta : true,
    show_photo: typeof obj.show_photo === 'boolean' ? obj.show_photo : false,
    sections: {
      summary: typeof sec.summary === 'boolean' ? sec.summary : true,
      education: typeof sec.education === 'boolean' ? sec.education : true,
      experience: typeof sec.experience === 'boolean' ? sec.experience : true,
      projects: typeof sec.projects === 'boolean' ? sec.projects : true,
      skills: typeof sec.skills === 'boolean' ? sec.skills : true,
      achievements: typeof sec.achievements === 'boolean' ? sec.achievements : true,
    },
    selected_project_ids: asStringArrayOrNull(obj.selected_project_ids),
    selected_achievement_ids: asStringArrayOrNull(obj.selected_achievement_ids),
  };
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
  serif: "'Times New Roman', Georgia, serif",
  sans: "Arial, Helvetica, 'Liberation Sans', sans-serif",
};
