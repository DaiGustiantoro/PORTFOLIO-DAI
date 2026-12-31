import {
  DEFAULT_WHATSAPP,
  loadLocalCvSettings,
  normalizeCvSettings,
  saveLocalCvSettings,
} from './cvSettings';
import { DEFAULT_PORTFOLIO } from './defaultData';
import { isValidImageFile, safeUrl, supabase } from './supabase';
import { MEDIA_BUCKET } from './supabaseConfig';
import type {
  AchievementRow,
  CvSettings,
  EducationRow,
  ExperienceRow,
  FetchPortfolioResult,
  PortfolioBundle,
  ProfileRow,
  ProjectRow,
  SkillGroupRow,
  SocialLinkRow,
} from './types';

function toStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val
      .map((item) => String(item ?? '').trim())
      .filter((item) => item.length > 0);
  }
  if (typeof val === 'string' && val.trim()) {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x ?? '').trim()).filter(Boolean);
      }
    } catch {
      return val
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function normalizeProfile(raw: Record<string, unknown>): ProfileRow {
  const fb = DEFAULT_PORTFOLIO.profile;
  const localCv = loadLocalCvSettings();
  const hasRemoteCv = raw.cv_settings && typeof raw.cv_settings === 'object';
  const cvSettings = hasRemoteCv
    ? normalizeCvSettings(raw.cv_settings)
    : localCv || normalizeCvSettings(fb.cv_settings);

  return {
    id: 1,
    full_name: String(raw.full_name || fb.full_name),
    nickname: String(raw.nickname || fb.nickname),
    headline: String(raw.headline || fb.headline),
    nim: String(raw.nim || fb.nim),
    major: String(raw.major || fb.major),
    class_semester: String(raw.class_semester || fb.class_semester),
    university: String(raw.university || fb.university),
    location: String(raw.location || fb.location),
    email: String(raw.email || fb.email),
    whatsapp: String(raw.whatsapp || fb.whatsapp || DEFAULT_WHATSAPP),
    photo_url: safeUrl(raw.photo_url as string | null) || null,
    summary: String(raw.summary || fb.summary),
    cv_settings: cvSettings,
    updated_at: raw.updated_at ? String(raw.updated_at) : undefined,
  };
}

function isMissingColumnError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const msg = String(err.message || '').toLowerCase();
  return (
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    (msg.includes('column') && (msg.includes('whatsapp') || msg.includes('cv_settings')))
  );
}

function normalizeProject(raw: Record<string, unknown>, idx: number): ProjectRow {
  return {
    id: String(raw.id || `project-${idx + 1}`),
    title: String(raw.title || ''),
    category: String(raw.category || 'Lainnya'),
    year: String(raw.year || ''),
    role: String(raw.role || ''),
    tools: String(raw.tools || ''),
    client: String(raw.client || ''),
    summary: String(raw.summary || ''),
    highlights: toStringArray(raw.highlights),
    image_url: safeUrl(raw.image_url as string | null) || null,
    demo_url: safeUrl(raw.demo_url as string | null) || null,
    sort_order: Number.isFinite(Number(raw.sort_order)) ? Number(raw.sort_order) : idx + 1,
  };
}

function normalizeExperience(raw: Record<string, unknown>, idx: number): ExperienceRow {
  return {
    id: String(raw.id || ''),
    role: String(raw.role || ''),
    organization: String(raw.organization || ''),
    period: String(raw.period || ''),
    location: String(raw.location || ''),
    bullets: toStringArray(raw.bullets),
    sort_order: Number.isFinite(Number(raw.sort_order)) ? Number(raw.sort_order) : idx + 1,
  };
}

function normalizeEducation(raw: Record<string, unknown>, idx: number): EducationRow {
  return {
    id: String(raw.id || ''),
    institution: String(raw.institution || ''),
    degree: String(raw.degree || ''),
    period: String(raw.period || ''),
    location: String(raw.location || ''),
    details: toStringArray(raw.details),
    sort_order: Number.isFinite(Number(raw.sort_order)) ? Number(raw.sort_order) : idx + 1,
  };
}

function normalizeAchievement(raw: Record<string, unknown>): AchievementRow {
  return {
    id: String(raw.id || ''),
    title: String(raw.title || ''),
    issuer: String(raw.issuer || ''),
    year: String(raw.year || ''),
    description: String(raw.description || ''),
    source_url: safeUrl(raw.source_url as string | null) || null,
    status: raw.status === 'draft' ? 'draft' : 'published',
  };
}

function normalizeSkillGroup(raw: Record<string, unknown>, idx: number): SkillGroupRow {
  return {
    id: String(raw.id || ''),
    label: String(raw.label || ''),
    items: String(raw.items || ''),
    sort_order: Number.isFinite(Number(raw.sort_order)) ? Number(raw.sort_order) : idx + 1,
  };
}

function normalizeSocialLink(raw: Record<string, unknown>, idx: number): SocialLinkRow {
  return {
    id: String(raw.id || ''),
    platform: String(raw.platform || ''),
    url: safeUrl(raw.url as string | null),
    sort_order: Number.isFinite(Number(raw.sort_order)) ? Number(raw.sort_order) : idx + 1,
  };
}

async function fetchPortfolioInternal(includeDrafts: boolean): Promise<FetchPortfolioResult> {
  const errors: string[] = [];
  let loadedCount = 0;

  const [
    profileRes,
    projectsRes,
    experiencesRes,
    educationRes,
    achievementsRes,
    skillsRes,
    socialRes,
  ] = await Promise.allSettled([
    supabase.from('profile').select('*').eq('id', 1).maybeSingle(),
    supabase.from('projects').select('*').order('sort_order', { ascending: true }),
    supabase.from('experiences').select('*').order('sort_order', { ascending: true }),
    supabase.from('education').select('*').order('sort_order', { ascending: true }),
    includeDrafts
      ? supabase.from('achievements').select('*').order('year', { ascending: false })
      : supabase
          .from('achievements')
          .select('*')
          .eq('status', 'published')
          .order('year', { ascending: false }),
    supabase.from('skills_grouped').select('*').order('sort_order', { ascending: true }),
    supabase.from('social_links').select('*').order('sort_order', { ascending: true }),
  ]);

  const localCvFallback = loadLocalCvSettings();
  let profile: ProfileRow = {
    ...DEFAULT_PORTFOLIO.profile,
    cv_settings: localCvFallback || DEFAULT_PORTFOLIO.profile.cv_settings,
  };
  if (profileRes.status === 'fulfilled') {
    if (profileRes.value.error) errors.push(`profile: ${profileRes.value.error.message}`);
    else if (profileRes.value.data) {
      profile = normalizeProfile(profileRes.value.data as Record<string, unknown>);
      loadedCount++;
    }
  } else {
    errors.push(`profile: ${String(profileRes.reason)}`);
  }

  let projects: ProjectRow[] = includeDrafts ? [] : DEFAULT_PORTFOLIO.projects;
  if (projectsRes.status === 'fulfilled') {
    if (projectsRes.value.error) errors.push(`projects: ${projectsRes.value.error.message}`);
    else if (projectsRes.value.data && projectsRes.value.data.length > 0) {
      projects = projectsRes.value.data.map((r, i) =>
        normalizeProject(r as Record<string, unknown>, i)
      );
      loadedCount++;
    }
  } else {
    errors.push(`projects: ${String(projectsRes.reason)}`);
  }

  let experiences: ExperienceRow[] = includeDrafts ? [] : DEFAULT_PORTFOLIO.experiences;
  if (experiencesRes.status === 'fulfilled') {
    if (experiencesRes.value.error)
      errors.push(`experiences: ${experiencesRes.value.error.message}`);
    else if (experiencesRes.value.data && experiencesRes.value.data.length > 0) {
      experiences = experiencesRes.value.data.map((r, i) =>
        normalizeExperience(r as Record<string, unknown>, i)
      );
      loadedCount++;
    }
  } else {
    errors.push(`experiences: ${String(experiencesRes.reason)}`);
  }

  let education: EducationRow[] = includeDrafts ? [] : DEFAULT_PORTFOLIO.education;
  if (educationRes.status === 'fulfilled') {
    if (educationRes.value.error) errors.push(`education: ${educationRes.value.error.message}`);
    else if (educationRes.value.data && educationRes.value.data.length > 0) {
      education = educationRes.value.data.map((r, i) =>
        normalizeEducation(r as Record<string, unknown>, i)
      );
      loadedCount++;
    }
  } else {
    errors.push(`education: ${String(educationRes.reason)}`);
  }

  let achievements: AchievementRow[] = includeDrafts ? [] : DEFAULT_PORTFOLIO.achievements;
  if (achievementsRes.status === 'fulfilled') {
    if (achievementsRes.value.error)
      errors.push(`achievements: ${achievementsRes.value.error.message}`);
    else if (achievementsRes.value.data && achievementsRes.value.data.length > 0) {
      achievements = achievementsRes.value.data.map((r) =>
        normalizeAchievement(r as Record<string, unknown>)
      );
      loadedCount++;
    }
  } else {
    errors.push(`achievements: ${String(achievementsRes.reason)}`);
  }

  let skills_grouped: SkillGroupRow[] = includeDrafts ? [] : DEFAULT_PORTFOLIO.skills_grouped;
  if (skillsRes.status === 'fulfilled') {
    if (skillsRes.value.error) errors.push(`skills_grouped: ${skillsRes.value.error.message}`);
    else if (skillsRes.value.data && skillsRes.value.data.length > 0) {
      skills_grouped = skillsRes.value.data.map((r, i) =>
        normalizeSkillGroup(r as Record<string, unknown>, i)
      );
      loadedCount++;
    }
  } else {
    errors.push(`skills_grouped: ${String(skillsRes.reason)}`);
  }

  let social_links: SocialLinkRow[] = includeDrafts ? [] : DEFAULT_PORTFOLIO.social_links;
  if (socialRes.status === 'fulfilled') {
    if (socialRes.value.error) errors.push(`social_links: ${socialRes.value.error.message}`);
    else if (socialRes.value.data && socialRes.value.data.length > 0) {
      social_links = socialRes.value.data
        .map((r, i) => normalizeSocialLink(r as Record<string, unknown>, i))
        .filter((s) => s.platform.trim().length > 0);
      loadedCount++;
    }
  } else {
    errors.push(`social_links: ${String(socialRes.reason)}`);
  }

  const source = loadedCount === 0 ? 'fallback' : loadedCount === 7 ? 'supabase' : 'partial';
  return {
    data: { profile, projects, experiences, education, achievements, skills_grouped, social_links },
    source,
    errors,
  };
}

/** Fetch data untuk halaman portofolio publik (otomatis fallback jika tabel kosong / offline) */
export function fetchPublicPortfolio(): Promise<FetchPortfolioResult> {
  return fetchPortfolioInternal(false);
}

/** Fetch data lengkap untuk panel /admin (termasuk pencapaian berstatus draft) */
export function fetchAdminPortfolio(): Promise<FetchPortfolioResult> {
  return fetchPortfolioInternal(true);
}

/** Konversi PortfolioBundle (format Supabase) ke payload sync iframe PORTFOLIO_DATA */
export function toIframeSyncPayload(bundle: PortfolioBundle) {
  const projectsMap: Record<
    string,
    {
      title: string;
      category: string;
      year: string;
      role: string;
      tools: string;
      client: string;
      summary: string;
      highlights: string[];
      imageUrl: string | null;
      demoUrl: string | null;
      sortOrder: number;
    }
  > = {};

  const sortedProjects = [...bundle.projects].sort((a, b) => a.sort_order - b.sort_order);
  for (const pr of sortedProjects) {
    projectsMap[pr.id] = {
      title: pr.title,
      category: pr.category,
      year: pr.year,
      role: pr.role,
      tools: pr.tools,
      client: pr.client,
      summary: pr.summary,
      highlights: pr.highlights,
      imageUrl: safeUrl(pr.image_url) || null,
      demoUrl: safeUrl(pr.demo_url) || null,
      sortOrder: pr.sort_order,
    };
  }

  return {
    profile: {
      fullName: bundle.profile.full_name,
      nickname: bundle.profile.nickname,
      headline: bundle.profile.headline,
      nim: bundle.profile.nim,
      major: bundle.profile.major,
      classSemester: bundle.profile.class_semester,
      university: bundle.profile.university,
      location: bundle.profile.location,
      email: bundle.profile.email,
      whatsapp: bundle.profile.whatsapp || DEFAULT_WHATSAPP,
      photoUrl: safeUrl(bundle.profile.photo_url) || null,
      summary: bundle.profile.summary,
    },
    education: [...bundle.education]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((ed) => ({
        institution: ed.institution,
        degree: ed.degree,
        period: ed.period,
        location: ed.location,
        details: ed.details,
      })),
    experiences: [...bundle.experiences]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((ex) => ({
        role: ex.role,
        organization: ex.organization,
        period: ex.period,
        location: ex.location,
        bullets: ex.bullets,
      })),
    projects: projectsMap,
    projectOrder: sortedProjects.map((p) => p.id),
    achievements: bundle.achievements
      .filter((ac) => ac.status === 'published')
      .map((ac) => ({
        title: ac.title,
        issuer: ac.issuer,
        year: ac.year,
        desc: ac.description,
        sourceUrl: safeUrl(ac.source_url) || null,
      })),
    skillsGrouped: [...bundle.skills_grouped]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((sk) => ({
        label: sk.label,
        items: sk.items,
      })),
    socialLinks: [...bundle.social_links]
      .sort((a, b) => a.sort_order - b.sort_order)
      .filter((s) => safeUrl(s.url))
      .map((s) => ({
        platform: s.platform,
        url: safeUrl(s.url),
      })),
  };
}

/** Upload gambar ke Storage bucket publik `portfolio-media` dengan validasi tipe & ukuran */
export async function uploadPortfolioImage(
  file: File,
  folder: 'profile' | 'projects' | 'cv'
): Promise<string> {
  const valid = isValidImageFile(file);
  if (!valid.ok) {
    throw new Error(valid.message);
  }
  const extMap: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };
  const ext = extMap[file.type] || 'png';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  const path = `${folder}/${Date.now()}-${rand}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(MEDIA_BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type,
    });
  if (uploadError) {
    throw new Error(`Upload gagal: ${uploadError.message}`);
  }
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}

/* ==================== ADMIN CRUD OPERATIONS ==================== */

export async function saveProfile(profile: ProfileRow): Promise<ProfileRow> {
  const normalizedCv = normalizeCvSettings(profile.cv_settings);
  saveLocalCvSettings(normalizedCv);

  const basePayload = {
    id: 1,
    full_name: profile.full_name.trim(),
    nickname: profile.nickname.trim(),
    headline: profile.headline.trim(),
    nim: profile.nim.trim(),
    major: profile.major.trim(),
    class_semester: profile.class_semester.trim(),
    university: profile.university.trim(),
    location: profile.location.trim(),
    email: profile.email.trim(),
    photo_url: safeUrl(profile.photo_url) || null,
    summary: profile.summary.trim(),
    updated_at: new Date().toISOString(),
  };

  const fullPayload = {
    ...basePayload,
    whatsapp: (profile.whatsapp || DEFAULT_WHATSAPP).trim(),
    cv_settings: normalizedCv,
  };

  const { data, error } = await supabase
    .from('profile')
    .upsert(fullPayload, { onConflict: 'id' })
    .select()
    .single();

  if (!error && data) {
    return normalizeProfile(data as Record<string, unknown>);
  }

  // Fallback jika kolom whatsapp / cv_settings belum dibuat di tabel Supabase
  if (isMissingColumnError(error)) {
    const retry = await supabase
      .from('profile')
      .upsert(basePayload, { onConflict: 'id' })
      .select()
      .single();
    if (retry.error) throw new Error(retry.error.message);
    return {
      ...normalizeProfile(retry.data as Record<string, unknown>),
      whatsapp: fullPayload.whatsapp,
      cv_settings: normalizedCv,
    };
  }

  if (error) throw new Error(error.message);
  return { ...profile, cv_settings: normalizedCv };
}

export interface SaveCvSettingsResult {
  cvSettings: CvSettings;
  savedToSupabase: boolean;
  warning?: string;
}

export async function saveCvSettings(
  profile: ProfileRow,
  rawSettings: CvSettings
): Promise<SaveCvSettingsResult> {
  const normalized = normalizeCvSettings(rawSettings);
  // Selalu simpan cadangan lokal agar pengaturan CV tidak pernah hilang
  saveLocalCvSettings(normalized);

  const { error } = await supabase
    .from('profile')
    .upsert(
      {
        id: 1,
        full_name: profile.full_name.trim(),
        nickname: profile.nickname.trim(),
        headline: profile.headline.trim(),
        nim: profile.nim.trim(),
        major: profile.major.trim(),
        class_semester: profile.class_semester.trim(),
        university: profile.university.trim(),
        location: profile.location.trim(),
        email: profile.email.trim(),
        photo_url: safeUrl(profile.photo_url) || null,
        summary: profile.summary.trim(),
        whatsapp: (profile.whatsapp || DEFAULT_WHATSAPP).trim(),
        cv_settings: normalized,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

  if (!error) {
    return { cvSettings: normalized, savedToSupabase: true };
  }

  return {
    cvSettings: normalized,
    savedToSupabase: false,
    warning: isMissingColumnError(error)
      ? 'Kolom profile.cv_settings (JSONB) belum ada di Supabase. Pengaturan sudah diamankan di localStorage browser.'
      : `Disimpan ke localStorage (Supabase: ${error.message}).`,
  };
}

export async function upsertProject(project: ProjectRow): Promise<ProjectRow> {
  const cleanId = project.id
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleanId) throw new Error('ID karya wajib diisi (huruf kecil & tanda hubung).');
  const cleanCategory = project.category.replace(/\s+/g, ' ').trim();
  if (!cleanCategory) throw new Error('Kategori karya wajib diisi.');
  const payload = {
    id: cleanId,
    title: project.title.trim(),
    category: cleanCategory,
    year: project.year.trim(),
    role: project.role.trim(),
    tools: project.tools.trim(),
    client: project.client.trim(),
    summary: project.summary.trim(),
    highlights: project.highlights.map((h) => h.trim()).filter(Boolean),
    image_url: safeUrl(project.image_url) || null,
    demo_url: safeUrl(project.demo_url) || null,
    sort_order: Number(project.sort_order) || 1,
  };
  const { data, error } = await supabase
    .from('projects')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();
  if (error) throw new Error(error.message);
  return normalizeProject(data as Record<string, unknown>, payload.sort_order - 1);
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('projects').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function swapProjectOrder(a: ProjectRow, b: ProjectRow): Promise<void> {
  const orderA = a.sort_order;
  const orderB = b.sort_order;
  const nextA = orderA === orderB ? orderB + 1 : orderB;
  const nextB = orderA === orderB ? orderA : orderA;
  const [resA, resB] = await Promise.all([
    supabase.from('projects').update({ sort_order: nextA }).eq('id', a.id),
    supabase.from('projects').update({ sort_order: nextB }).eq('id', b.id),
  ]);
  if (resA.error) throw new Error(resA.error.message);
  if (resB.error) throw new Error(resB.error.message);
}

export async function upsertExperience(item: ExperienceRow): Promise<ExperienceRow> {
  const payload = {
    ...(item.id ? { id: item.id } : {}),
    role: item.role.trim(),
    organization: item.organization.trim(),
    period: item.period.trim(),
    location: item.location.trim(),
    bullets: item.bullets.map((b) => b.trim()).filter(Boolean),
    sort_order: Number(item.sort_order) || 1,
  };
  const query = item.id
    ? supabase.from('experiences').upsert(payload, { onConflict: 'id' })
    : supabase.from('experiences').insert(payload);
  const { data, error } = await query.select().single();
  if (error) throw new Error(error.message);
  return normalizeExperience(data as Record<string, unknown>, payload.sort_order - 1);
}

export async function deleteExperience(id: string): Promise<void> {
  const { error } = await supabase.from('experiences').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertEducation(item: EducationRow): Promise<EducationRow> {
  const payload = {
    ...(item.id ? { id: item.id } : {}),
    institution: item.institution.trim(),
    degree: item.degree.trim(),
    period: item.period.trim(),
    location: item.location.trim(),
    details: item.details.map((d) => d.trim()).filter(Boolean),
    sort_order: Number(item.sort_order) || 1,
  };
  const query = item.id
    ? supabase.from('education').upsert(payload, { onConflict: 'id' })
    : supabase.from('education').insert(payload);
  const { data, error } = await query.select().single();
  if (error) throw new Error(error.message);
  return normalizeEducation(data as Record<string, unknown>, payload.sort_order - 1);
}

export async function deleteEducation(id: string): Promise<void> {
  const { error } = await supabase.from('education').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertSkillGroup(item: SkillGroupRow): Promise<SkillGroupRow> {
  const payload = {
    ...(item.id ? { id: item.id } : {}),
    label: item.label.trim(),
    items: item.items.trim(),
    sort_order: Number(item.sort_order) || 1,
  };
  const query = item.id
    ? supabase.from('skills_grouped').upsert(payload, { onConflict: 'id' })
    : supabase.from('skills_grouped').insert(payload);
  const { data, error } = await query.select().single();
  if (error) throw new Error(error.message);
  return normalizeSkillGroup(data as Record<string, unknown>, payload.sort_order - 1);
}

export async function deleteSkillGroup(id: string): Promise<void> {
  const { error } = await supabase.from('skills_grouped').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertAchievement(item: AchievementRow): Promise<AchievementRow> {
  const payload = {
    ...(item.id ? { id: item.id } : {}),
    title: item.title.trim(),
    issuer: item.issuer.trim(),
    year: item.year.trim(),
    description: item.description.trim(),
    source_url: safeUrl(item.source_url) || null,
    status: item.status === 'draft' ? 'draft' : 'published',
  };
  const query = item.id
    ? supabase.from('achievements').upsert(payload, { onConflict: 'id' })
    : supabase.from('achievements').insert(payload);
  const { data, error } = await query.select().single();
  if (error) throw new Error(error.message);
  return normalizeAchievement(data as Record<string, unknown>);
}

export async function deleteAchievement(id: string): Promise<void> {
  const { error } = await supabase.from('achievements').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/** Fetch daftar pencapaian terbaru (termasuk draft) untuk refresh cepat di /admin */
export async function fetchAdminAchievements(): Promise<AchievementRow[]> {
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .order('year', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map((r) => normalizeAchievement(r as Record<string, unknown>));
}

export async function upsertSocialLink(item: SocialLinkRow): Promise<SocialLinkRow> {
  const cleanUrl = safeUrl(item.url);
  if (!cleanUrl) throw new Error('URL tautan harus diawali http:// atau https://.');
  const payload = {
    ...(item.id ? { id: item.id } : {}),
    platform: item.platform.trim(),
    url: cleanUrl,
    sort_order: Number(item.sort_order) || 1,
  };
  const query = item.id
    ? supabase.from('social_links').upsert(payload, { onConflict: 'id' })
    : supabase.from('social_links').insert(payload);
  const { data, error } = await query.select().single();
  if (error) throw new Error(error.message);
  return normalizeSocialLink(data as Record<string, unknown>, payload.sort_order - 1);
}

export async function deleteSocialLink(id: string): Promise<void> {
  const { error } = await supabase.from('social_links').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export interface SeedResult {
  synced: Record<string, number>;
  errors: string[];
}

/**
 * Seed idempoten sekali klik: memasukkan semua data lokal bawaan ke Supabase
 * menggunakan upsert berdasarkan PK deterministik agar aman diklik ulang.
 */
export async function seedInitialDataToSupabase(): Promise<SeedResult> {
  const synced: Record<string, number> = {};
  const errors: string[] = [];
  const d = DEFAULT_PORTFOLIO;

  const pRes = await supabase
    .from('profile')
    .upsert({ ...d.profile, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (pRes.error && isMissingColumnError(pRes.error)) {
    const { whatsapp: _w, cv_settings: _c, ...baseProfile } = d.profile;
    const retryP = await supabase
      .from('profile')
      .upsert({ ...baseProfile, updated_at: new Date().toISOString() }, { onConflict: 'id' });
    if (retryP.error) errors.push(`profile: ${retryP.error.message}`);
    else synced.profile = 1;
  } else if (pRes.error) {
    errors.push(`profile: ${pRes.error.message}`);
  } else {
    synced.profile = 1;
  }

  const prRes = await supabase.from('projects').upsert(d.projects, { onConflict: 'id' });
  if (prRes.error) errors.push(`projects: ${prRes.error.message}`);
  else synced.projects = d.projects.length;

  const exRes = await supabase.from('experiences').upsert(d.experiences, { onConflict: 'id' });
  if (exRes.error) errors.push(`experiences: ${exRes.error.message}`);
  else synced.experiences = d.experiences.length;

  const edRes = await supabase.from('education').upsert(d.education, { onConflict: 'id' });
  if (edRes.error) errors.push(`education: ${edRes.error.message}`);
  else synced.education = d.education.length;

  const acRes = await supabase.from('achievements').upsert(d.achievements, { onConflict: 'id' });
  if (acRes.error) errors.push(`achievements: ${acRes.error.message}`);
  else synced.achievements = d.achievements.length;

  const skRes = await supabase.from('skills_grouped').upsert(d.skills_grouped, { onConflict: 'id' });
  if (skRes.error) errors.push(`skills_grouped: ${skRes.error.message}`);
  else synced.skills_grouped = d.skills_grouped.length;

  const soRes = await supabase.from('social_links').upsert(d.social_links, { onConflict: 'id' });
  if (soRes.error) errors.push(`social_links: ${soRes.error.message}`);
  else synced.social_links = d.social_links.length;

  return { synced, errors };
}
