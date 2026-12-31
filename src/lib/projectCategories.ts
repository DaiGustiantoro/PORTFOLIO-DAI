export const DEFAULT_PROJECT_CATEGORIES = [
  'Video & Color Grading',
  '3D & Animasi',
  'Desain & Branding',
  'Web & Konten',
  'IoT & Hardware',
] as const;

export type ProjectCategoryIconKey = 'film' | 'box' | 'palette' | 'globe' | 'cpu' | 'tag';

export interface ProjectCategoryStyle {
  iconKey: ProjectCategoryIconKey;
  badgeClass: string;
  artworkGradient: string;
}

const KNOWN_CATEGORY_STYLES: Record<string, ProjectCategoryStyle> = {
  'video & color grading': {
    iconKey: 'film',
    badgeClass: 'bg-[#eef4ff] text-[#0046c7] border-[#0061ff]/20',
    artworkGradient: 'from-[#10192e] via-[#1c335c] to-[#0061ff]',
  },
  '3d & animasi': {
    iconKey: 'box',
    badgeClass: 'bg-[#f2f0ff] text-[#4338ca] border-[#6c5cff]/20',
    artworkGradient: 'from-[#161529] via-[#342a7a] to-[#6c5cff]',
  },
  'desain & branding': {
    iconKey: 'palette',
    badgeClass: 'bg-[#f3f5f8] text-[#182235] border-[#101114]/12',
    artworkGradient: 'from-[#101114] via-[#222c40] to-[#3f5275]',
  },
  'web & konten': {
    iconKey: 'globe',
    badgeClass: 'bg-[#eef6fb] text-[#1d3f5e] border-[#1d3f5e]/18',
    artworkGradient: 'from-[#0d1b2a] via-[#1b3a57] to-[#2563eb]',
  },
  'iot & hardware': {
    iconKey: 'cpu',
    badgeClass: 'bg-[#ecfeff] text-[#0e4f5e] border-[#0e7490]/20',
    artworkGradient: 'from-[#0b192c] via-[#124559] to-[#0e7490]',
  },
};

const FALLBACK_NAVY_STYLES: ProjectCategoryStyle[] = [
  {
    iconKey: 'tag',
    badgeClass: 'bg-[#f1f5f9] text-[#1e293b] border-[#1e293b]/15',
    artworkGradient: 'from-[#101114] via-[#24324a] to-[#0061ff]',
  },
  {
    iconKey: 'tag',
    badgeClass: 'bg-[#eef2f7] text-[#162a4a] border-[#162a4a]/15',
    artworkGradient: 'from-[#0f172a] via-[#1e3a5f] to-[#335c8a]',
  },
  {
    iconKey: 'tag',
    badgeClass: 'bg-[#eff4ff] text-[#1d3566] border-[#1d3566]/15',
    artworkGradient: 'from-[#111827] via-[#1e3a8a] to-[#2563eb]',
  },
];

/**
 * Normalisasi nama kategori: rapikan spasi ganda di tengah dan trim tepi.
 */
export function normalizeCategoryName(raw: string | null | undefined): string {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Mengumpulkan daftar kategori unik secara case-insensitive sambil menjaga ejaan tampil pertama.
 */
export function collectProjectCategories(
  projects: ReadonlyArray<{ category?: string | null }>,
  options?: { includeDefaults?: boolean; extra?: ReadonlyArray<string | null | undefined> }
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (raw: string | null | undefined) => {
    const clean = normalizeCategoryName(raw);
    if (!clean) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(clean);
  };

  if (options?.includeDefaults) {
    for (const preset of DEFAULT_PROJECT_CATEGORIES) {
      pushUnique(preset);
    }
  }

  for (const p of projects) {
    pushUnique(p.category);
  }

  if (options?.extra) {
    for (const item of options.extra) {
      pushUnique(item);
    }
  }

  return result;
}

/**
 * Membandingkan dua kategori dengan aman (abaikan spasi berlebih & beda huruf besar/kecil).
 */
export function isSameCategory(
  a: string | null | undefined,
  b: string | null | undefined
): boolean {
  return normalizeCategoryName(a).toLowerCase() === normalizeCategoryName(b).toLowerCase();
}

function simpleHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Mengambil styling badge & warna fallback navy-and-white untuk kategori apa pun (termasuk kustom).
 */
export function getProjectCategoryStyle(category: string | null | undefined): ProjectCategoryStyle {
  const clean = normalizeCategoryName(category).toLowerCase();
  if (!clean) return FALLBACK_NAVY_STYLES[0];

  const exact = KNOWN_CATEGORY_STYLES[clean];
  if (exact) return exact;

  if (/\b(iot|hardware|arduino|esp32|esp8266|sensor|mikrokontroler|microcontroller|robot|embedded)\b/.test(clean)) {
    return KNOWN_CATEGORY_STYLES['iot & hardware'];
  }
  if (/\b(video|film|color|grading|motion|edit)\b/.test(clean)) {
    return KNOWN_CATEGORY_STYLES['video & color grading'];
  }
  if (/\b(3d|animasi|animation|blender|modeling|render)\b/.test(clean)) {
    return KNOWN_CATEGORY_STYLES['3d & animasi'];
  }
  if (/\b(desain|design|brand|branding|grafis|poster|logo|ui\/ux|figma)\b/.test(clean)) {
    return KNOWN_CATEGORY_STYLES['desain & branding'];
  }
  if (/\b(web|konten|content|app|aplikasi|game|frontend|fullstack)\b/.test(clean)) {
    return KNOWN_CATEGORY_STYLES['web & konten'];
  }

  return FALLBACK_NAVY_STYLES[simpleHash(clean) % FALLBACK_NAVY_STYLES.length];
}
