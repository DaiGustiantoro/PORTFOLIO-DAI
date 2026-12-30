import type { AppRoute } from './router';
import type { HeroMetricCard } from './siteContent';
import type { AchievementRow, PortfolioBundle, SkillGroupRow } from './types';

/**
 * Pecah string daftar tools/keahlian (dipisah koma, titik koma, atau baris baru)
 * menjadi array bersih tanpa duplikat kosong.
 */
export function parseSkillItems(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const items: string[] = [];
  let buffer = '';
  let depth = 0;

  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw[i];
    if (ch === '(') {
      depth += 1;
      buffer += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      buffer += ch;
    } else if ((ch === ',' || ch === ';' || ch === '\n') && depth === 0) {
      const trimmed = buffer.trim();
      if (trimmed) items.push(trimmed);
      buffer = '';
    } else {
      buffer += ch;
    }
  }
  const tail = buffer.trim();
  if (tail) items.push(tail);
  return items;
}

/**
 * Hitung jumlah tools unik (case-insensitive) dari seluruh baris skills_grouped.
 */
export function countUniqueTools(skillsGrouped: SkillGroupRow[]): number {
  const unique = new Set<string>();
  for (const group of skillsGrouped) {
    for (const item of parseSkillItems(group.items)) {
      unique.add(item.toLowerCase());
    }
  }
  return unique.size;
}

/**
 * Ambil kategori badge yang konsisten untuk item pencapaian / sertifikasi.
 */
export function inferAchievementBadge(title: string): string {
  const lower = (title || '').toLowerCase();
  if (lower.includes('bnsp') || lower.includes('sertifikasi')) return 'Sertifikasi Nasional';
  if (lower.includes('juara') || lower.includes('lomba') || lower.includes('penghargaan')) {
    return 'Penghargaan Kompetisi';
  }
  if (lower.includes('cisco') || lower.includes('credential') || lower.includes('kredensial')) {
    return 'Kredensial Digital IT';
  }
  return 'Pencapaian';
}

/**
 * Ekstrak tahun 4 digit terbaru untuk pengurutan kronologis (terbaru di atas).
 */
export function extractYearSortKey(yearText: string | null | undefined): number {
  if (!yearText) return 0;
  const matches = yearText.match(/\b(19|20)\d{2}\b/g);
  if (!matches || matches.length === 0) return 0;
  return Math.max(...matches.map((y) => Number(y)));
}

/**
 * Filter hanya pencapaian berstatus `published` lalu urutkan terbaru di atas.
 */
export function getPublishedAchievementsSorted(achievements: AchievementRow[]): AchievementRow[] {
  return achievements
    .map((item, idx) => ({ item, idx, yearKey: extractYearSortKey(item.year) }))
    .filter((entry) => entry.item.status === 'published')
    .sort((a, b) => {
      if (b.yearKey !== a.yearKey) return b.yearKey - a.yearKey;
      return a.idx - b.idx;
    })
    .map((entry) => entry.item);
}

export interface PortfolioStatsCounts {
  projects: number;
  achievements: number;
  experiences: number;
  tools: number;
}

export function computePortfolioStats(bundle: PortfolioBundle): PortfolioStatsCounts {
  return {
    projects: bundle.projects.length,
    achievements: bundle.achievements.filter((a) => a.status === 'published').length,
    experiences: bundle.experiences.length,
    tools: countUniqueTools(bundle.skills_grouped),
  };
}

export interface ResolvedMetricCardMeta {
  value: number;
  suffix: string;
  title: string;
  route: AppRoute | null;
}

/**
 * Hubungkan kartu statistik beranda dengan angka aktual Supabase dan rute halaman detailnya.
 * Menjaga kompatibilitas penuh dengan konfigurasi `site_content` lama yang mungkin masih
 * memakai `value_source: 'static'` pada kartu coordinator/tools.
 */
export function resolveMetricCardMeta(
  card: HeroMetricCard,
  counts: PortfolioStatsCounts
): ResolvedMetricCardMeta {
  const idLower = (card.id || '').toLowerCase();
  const titleLower = (card.title || '').toLowerCase();

  if (
    card.value_source === 'projects_count' ||
    idLower === 'projects' ||
    titleLower.includes('proyek') ||
    titleLower.includes('karya')
  ) {
    return {
      value: counts.projects,
      suffix: '',
      title: card.title,
      route: '/proyek',
    };
  }

  if (
    card.value_source === 'achievements_count' ||
    idLower === 'achievements' ||
    titleLower.includes('sertifikasi') ||
    titleLower.includes('prestasi') ||
    titleLower.includes('pencapaian')
  ) {
    return {
      value: counts.achievements,
      suffix: '',
      title: card.title,
      route: '/sertifikasi',
    };
  }

  if (
    card.value_source === 'experiences_count' ||
    idLower === 'coordinator' ||
    idLower === 'experiences' ||
    titleLower.includes('koordinator') ||
    titleLower.includes('pengalaman')
  ) {
    // Jika masih memakai label lama "Peran Koordinator Aktif", rapikan agar akurat
    // dengan jumlah seluruh entri pengalaman yang tampil di /pengalaman.
    const nextTitle =
      card.title.trim().toLowerCase() === 'peran koordinator aktif'
        ? 'Pengalaman & Peran'
        : card.title;
    return {
      value: counts.experiences,
      suffix: '',
      title: nextTitle,
      route: '/pengalaman',
    };
  }

  if (
    card.value_source === 'tools_count' ||
    idLower === 'tools' ||
    titleLower.includes('tool')
  ) {
    return {
      value: counts.tools,
      suffix: '',
      title: card.title,
      route: '/tools',
    };
  }

  return {
    value: card.static_value,
    suffix: card.suffix || '',
    title: card.title,
    route: null,
  };
}
