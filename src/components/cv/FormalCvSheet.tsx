import { useLayoutEffect, useRef } from 'react';
import { Globe, Mail, MapPin, Phone } from 'lucide-react';
import {
  CV_FONT_STACKS,
  extractOrganizationsForCv,
  formatWhatsappDisplay,
  normalizeCvSettings,
  resolveCvTextSizePreset,
  SAFE_PRINT_BOTTOM_BUFFER_PX,
  splitAchievementsForCv,
  truncateClean,
} from '../../lib/cvSettings';
import { computePortfolioStats, parseSkillItems } from '../../lib/statsHelpers';
import { safeUrl } from '../../lib/supabase';
import type {
  AchievementRow,
  CvFontSize,
  ExperienceRow,
  PortfolioBundle,
  SocialLinkRow,
} from '../../lib/types';

export interface FormalCvResolvedData {
  fullName: string;
  headline: string;
  rolePill: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  websiteLabel: string;
  portfolioLink: string;
  academicLine: string;
  photoUrl: string | null;
  showPhoto: boolean;
  activitiesSummary: string;
  fontFamily: string;
  fontSize: CvFontSize;
  lang: 'id' | 'en';
  stats: {
    projects: number;
    achievements: number;
    experiences: number;
    tools: number;
  };
  sections: {
    summary: boolean;
    education: boolean;
    experience: boolean;
    projects: boolean;
    skills: boolean;
    achievements: boolean;
    organizations: boolean;
    certifications: boolean;
    activities: boolean;
    social_links: boolean;
  };
  labels: {
    summary: string;
    contact: string;
    education: string;
    certifications: string;
    organizations: string;
    experience: string;
    projects: string;
    skills: string;
    achievements: string;
    activities: string;
    socialLinks: string;
    toolsLabel: string;
    statProjects: string;
    statAchievements: string;
    statExperiences: string;
    statTools: string;
  };
  education: PortfolioBundle['education'];
  experiences: ExperienceRow[];
  organizations: ExperienceRow[];
  projects: PortfolioBundle['projects'];
  skills: PortfolioBundle['skills_grouped'];
  certifications: AchievementRow[];
  awards: AchievementRow[];
  achievements: AchievementRow[];
  socialLinks: SocialLinkRow[];
}

function formatShortUrl(url: string): string {
  return url
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');
}

function deriveRolePill(headline: string, override?: string): string {
  const custom = (override || '').trim();
  if (custom) return custom;
  const cleaned = headline
    .split(/·|\|/)[0]
    .trim();
  return truncateClean(cleaned || 'Kreatif & Teknologi', 44);
}

function deriveCompactLocation(location: string): string {
  const parts = location
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length <= 2) return location.trim();
  return parts.slice(0, 2).join(', ');
}

export function resolveFormalCvData(bundle: PortfolioBundle): FormalCvResolvedData {
  const s = normalizeCvSettings(bundle.profile.cv_settings);
  const p = bundle.profile;
  const lang = s.language;

  const fullName = s.full_name.trim() || p.full_name;
  const headline = s.headline.trim() || p.headline;
  const rolePill = deriveRolePill(headline, s.role_pill);
  const rawSummary = s.summary.trim() || p.summary;
  const summary = truncateClean(rawSummary, 290);
  const email = s.email.trim() || p.email;
  const phone = s.phone.trim() || formatWhatsappDisplay(p.whatsapp);
  const location = deriveCompactLocation(s.location.trim() || p.location);

  const fallbackSocial = bundle.social_links.find((l) =>
    /portfolio|web|site/i.test(l.platform)
  );
  const rawPortfolioUrl =
    safeUrl(s.portfolio_link.trim()) ||
    (fallbackSocial ? safeUrl(fallbackSocial.url) : '') ||
    'https://gustiantoro.my.id';
  const portfolioLink = rawPortfolioUrl;
  const websiteLabel = formatShortUrl(rawPortfolioUrl);

  const academicParts = [p.major, p.class_semester, p.nim ? `NIM ${p.nim}` : '']
    .map((x) => x.trim())
    .filter(Boolean);
  const academicLine = s.show_academic_meta ? academicParts.join(' · ') : '';

  const allSortedProjects = [...bundle.projects].sort((a, b) => a.sort_order - b.sort_order);
  const filteredProjects =
    s.selected_project_ids === null
      ? allSortedProjects
      : allSortedProjects.filter((item) => s.selected_project_ids!.includes(item.id));
  const maxProjects = s.max_projects ?? 4;
  const projects = filteredProjects.slice(0, maxProjects);

  const publishedAchievements = bundle.achievements.filter((a) => a.status === 'published');
  const selectedAchievements =
    s.selected_achievement_ids === null
      ? publishedAchievements
      : publishedAchievements.filter((item) => s.selected_achievement_ids!.includes(item.id));
  const { certifications: rawCerts, awards: rawAwards } =
    splitAchievementsForCv(selectedAchievements);

  const maxCerts = s.max_certifications ?? 3;
  const maxAwards = s.max_awards ?? 4;
  const certifications = rawCerts.slice(0, maxCerts);
  // Jika semua pencapaian ternyata terdeteksi sebagai sertifikasi dan kolom kanan kosong, tampilkan sisa agar tetap informatif
  const awards =
    rawAwards.length > 0
      ? rawAwards.slice(0, maxAwards)
      : rawCerts.slice(maxCerts, maxCerts + maxAwards);

  const allExperiences = [...bundle.experiences].sort((a, b) => a.sort_order - b.sort_order);
  const maxExperiences = s.max_experiences ?? 4;
  const experiences = allExperiences.slice(0, maxExperiences);

  const maxOrgs = s.max_organizations ?? 3;
  const organizations = extractOrganizationsForCv(allExperiences, maxOrgs);

  const defaultActivityCandidate = allExperiences.find((ex) =>
    /volunteer|relawan|panitia|kolaborasi|komunitas/i.test(`${ex.role} ${ex.organization}`)
  );
  const activitiesSummary =
    (s.activities_summary || '').trim() ||
    (defaultActivityCandidate
      ? truncateClean(
          `${defaultActivityCandidate.role} di ${defaultActivityCandidate.organization}${
            defaultActivityCandidate.bullets[0]
              ? ` — ${defaultActivityCandidate.bullets[0]}`
              : ''
          }`,
          210
        )
      : '');

  const cvPhotoCandidate = safeUrl(s.photo_url) || null;
  const activePhotoUrl = s.show_photo ? cvPhotoCandidate : null;

  const stats = computePortfolioStats(bundle);

  const socialLinks = bundle.social_links.filter((l) => {
    const u = safeUrl(l.url);
    return Boolean(u && !/^mailto:/i.test(u) && l.platform?.trim());
  });

  const labels =
    lang === 'en'
      ? {
          summary: 'PROFILE',
          contact: 'CONTACT',
          education: 'EDUCATION',
          certifications: 'CERTIFICATIONS',
          organizations: 'ORGANIZATIONS',
          experience: 'EXPERIENCE',
          projects: 'SELECTED PROJECTS',
          skills: 'SKILLS & TOOLS',
          achievements: 'AWARDS & HONORS',
          activities: 'ACTIVITIES & CONTRIBUTIONS',
          socialLinks: 'LINKS',
          toolsLabel: 'Tools',
          statProjects: 'Projects',
          statAchievements: 'Certs & Awards',
          statExperiences: 'Experiences',
          statTools: 'Tools',
        }
      : {
          summary: 'PROFIL',
          contact: 'KONTAK',
          education: 'PENDIDIKAN',
          certifications: 'SERTIFIKASI',
          organizations: 'ORGANISASI',
          experience: 'PENGALAMAN',
          projects: 'PROYEK PILIHAN',
          skills: 'KEAHLIAN & TOOLS',
          achievements: 'PENGHARGAAN & PRESTASI',
          activities: 'KEGIATAN & KONTRIBUSI',
          socialLinks: 'TAUTAN PROFIL',
          toolsLabel: 'Tools',
          statProjects: 'Karya',
          statAchievements: 'Prestasi',
          statExperiences: 'Pengalaman',
          statTools: 'Tools',
        };

  return {
    fullName,
    headline,
    rolePill,
    summary,
    email,
    phone,
    location,
    websiteLabel,
    portfolioLink,
    academicLine,
    photoUrl: activePhotoUrl,
    showPhoto: Boolean(activePhotoUrl),
    activitiesSummary,
    fontFamily: CV_FONT_STACKS[s.font_family],
    fontSize: s.font_size,
    lang,
    stats,
    sections: {
      summary: s.sections.summary,
      education: s.sections.education,
      experience: s.sections.experience,
      projects: s.sections.projects,
      skills: s.sections.skills,
      achievements: s.sections.achievements,
      organizations: s.sections.organizations ?? true,
      certifications: s.sections.certifications ?? true,
      activities: s.sections.activities ?? true,
      social_links: s.sections.social_links ?? true,
    },
    labels,
    education: [...bundle.education].sort((a, b) => a.sort_order - b.sort_order).slice(0, 2),
    experiences,
    organizations,
    projects,
    skills: [...bundle.skills_grouped].sort((a, b) => a.sort_order - b.sort_order).slice(0, 6),
    certifications,
    awards,
    achievements: selectedAchievements,
    socialLinks: socialLinks.slice(0, 4),
  };
}

interface FormalCvSheetProps {
  bundle: PortfolioBundle;
  sheetId?: string;
  compactPreview?: boolean;
  onOverflowChange?: (overflowPx: number) => void;
}

function LeftHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="cv-text-heading-left cv-heading-space flex items-center gap-1.5 font-extrabold uppercase tracking-[0.11em] text-[#0f172a] border-b border-[#0f172a]/12">
      <span className="inline-block h-1.5 w-1.5 rounded-[2px] bg-[#0061ff] shrink-0" />
      <span>{children}</span>
    </h2>
  );
}

function RightHeading({
  children,
  accentClass = 'bg-[#0061ff]',
}: {
  children: React.ReactNode;
  accentClass?: string;
}) {
  return (
    <h2 className="cv-text-heading-right cv-heading-space flex items-center gap-1.5 font-extrabold uppercase tracking-[0.1em] text-[#0f172a] border-b border-[#0f172a]/12">
      <span className={`inline-block h-2 w-2 rounded-[2.5px] ${accentClass} shrink-0`} />
      <span>{children}</span>
    </h2>
  );
}

function StatTile({
  value,
  label,
}: {
  value: number;
  label: string;
  compact?: boolean;
}) {
  return (
    <div className="cv-stat-pad rounded-xl border border-[#0f172a]/10 bg-white flex flex-col justify-center">
      <div className="cv-text-stat-val font-extrabold tracking-tight text-[#0f172a] tabular-nums">
        {value}
      </div>
      <div className="cv-text-stat-label mt-1 font-bold uppercase tracking-[0.06em] text-[#64748b]">
        {label}
      </div>
    </div>
  );
}

/**
 * Lembar CV 1 halaman bergaya modern editorial selaras dengan gustiantoro.my.id:
 * - Dimensi tetap 210mm × 297mm (strictly 1 halaman saat cetak PDF)
 * - Header adaptif otomatis (Dengan Foto vs Tanpa Foto — tanpa ruang kosong)
 * - Strip statistik dinamis + body 2 kolom (~35.5% kiri / 64.5% kanan)
 */
export function FormalCvSheet({
  bundle,
  sheetId = 'cv-print-sheet',
  onOverflowChange,
}: FormalCvSheetProps) {
  const cv = resolveFormalCvData(bundle);
  const preset = resolveCvTextSizePreset(cv.fontSize);
  const sheetRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!onOverflowChange) return;
    const sheet = sheetRef.current;
    const inner = innerRef.current;
    if (!sheet || !inner) return;

    const measure = () => {
      const styles = window.getComputedStyle(sheet);
      const padTop = parseFloat(styles.paddingTop) || 0;
      const padBottom = parseFloat(styles.paddingBottom) || 0;
      const safeAvailHeight =
        sheet.clientHeight - padTop - padBottom - SAFE_PRINT_BOTTOM_BUFFER_PX;
      const prevMinHeight = inner.style.minHeight;
      inner.style.minHeight = '0';
      const naturalContentHeight = inner.scrollHeight;
      inner.style.minHeight = prevMinHeight;
      onOverflowChange(Math.max(0, Math.ceil(naturalContentHeight - safeAvailHeight)));
    };

    measure();
    const rafId = window.requestAnimationFrame(measure);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(measure);
      ro.observe(inner);
    }
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measure();
      });
    }
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [
    onOverflowChange,
    bundle,
    preset.fontScale,
    preset.spaceScale,
    preset.lineHeight,
    preset.paddingMm.y,
    preset.paddingMm.x,
    cv.fontFamily,
  ]);

  const metricItems = [
    { label: cv.labels.statProjects, value: cv.stats.projects },
    { label: cv.labels.statAchievements, value: cv.stats.achievements },
    { label: cv.labels.statExperiences, value: cv.stats.experiences },
    { label: cv.labels.statTools, value: cv.stats.tools },
  ];

  const sheetStyle = {
    fontFamily: cv.fontFamily,
    '--cv-font-scale': String(preset.fontScale),
    '--cv-space-scale': String(preset.spaceScale),
    '--cv-line-height': String(preset.lineHeight),
    '--cv-pad-y': `${preset.paddingMm.y}mm`,
    '--cv-pad-x': `${preset.paddingMm.x}mm`,
  } as React.CSSProperties;

  return (
    <article
      ref={sheetRef}
      id={sheetId}
      className="cv-paper-sheet"
      style={sheetStyle}
    >
      <div ref={innerRef} className="cv-sheet-inner flex flex-col shrink-0 min-h-full">
        {/* ================= HEADER ADAPTIF ================= */}
        {cv.showPhoto && cv.photoUrl ? (
          /* MODE DENGAN FOTO */
          <header className="cv-header-with-photo cv-header-pad flex items-stretch gap-3.5 border-b border-[#0f172a]/12">
            <div className="relative shrink-0 self-start">
              <img
                src={cv.photoUrl}
                alt={cv.fullName}
                className="h-[32mm] w-[26.5mm] rounded-2xl object-cover border border-[#0f172a]/12 bg-[#f4f6fa]"
              />
              <span
                aria-hidden="true"
                className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-[#c6f135] border-2 border-white"
              />
            </div>

            <div className="min-w-0 flex-1 flex flex-col justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="cv-text-name-photo font-extrabold tracking-tight text-[#0f172a]">
                    {cv.fullName}
                  </h1>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="cv-pill-pad cv-text-sub inline-flex items-center gap-1 rounded-full bg-[#eef4ff] border border-[#0061ff]/20 font-bold text-[#0050d8]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#0061ff]" />
                    {cv.rolePill}
                  </span>
                  {cv.academicLine ? (
                    <span className="cv-text-meta font-semibold text-[#64748b]">
                      {cv.academicLine}
                    </span>
                  ) : null}
                </div>
                {cv.sections.summary && cv.summary ? (
                  <p className="cv-text-body mt-1.5 line-clamp-3 text-[#334155]">
                    {cv.summary}
                  </p>
                ) : null}
              </div>

              <div className="grid grid-cols-4 gap-2 pt-0.5">
                {metricItems.map((m) => (
                  <StatTile key={m.label} value={m.value} label={m.label} />
                ))}
              </div>
            </div>
          </header>
        ) : (
          /* MODE TANPA FOTO — 2 sisi seimbang lebar penuh tanpa slot kosong */
          <header className="cv-header-no-photo cv-header-pad grid grid-cols-[1.62fr_1fr] gap-4 items-center border-b border-[#0f172a]/12">
            <div className="min-w-0">
              <h1 className="cv-text-name font-extrabold tracking-tight text-[#0f172a]">
                {cv.fullName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="cv-pill-pad cv-text-sub inline-flex items-center gap-1.5 rounded-full bg-[#0f172a] font-bold text-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#c6f135]" />
                  {cv.rolePill}
                </span>
                {cv.academicLine ? (
                  <span className="cv-text-meta font-semibold text-[#64748b]">
                    {cv.academicLine}
                  </span>
                ) : null}
              </div>
              {cv.sections.summary && cv.summary ? (
                <p className="cv-text-body mt-1.5 line-clamp-3 text-[#334155]">
                  {cv.summary}
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-[#0f172a]/10 bg-[#f4f6fa] p-2">
              <div className="grid grid-cols-2 gap-1.5">
                {metricItems.map((m) => (
                  <StatTile key={m.label} value={m.value} label={m.label} />
                ))}
              </div>
            </div>
          </header>
        )}

        {/* ================= BODY 2 KOLOM (~35.5% : 64.5%) ================= */}
        <div className="cv-body-gap grid grid-cols-[35.5%_1fr] items-stretch">
          {/* KOLOM KIRI — mengalir rapi dari atas ke bawah tanpa ruang kosong di tengah */}
          <aside className="cv-aside-pad cv-col-gap rounded-2xl border border-[#e3e8f0] bg-[#f5f7fb] flex flex-col min-w-0">
            {/* KONTAK */}
            <section>
              <LeftHeading>{cv.labels.contact}</LeftHeading>
              <ul className="cv-list-gap-tight cv-text-sub text-[#1e293b]">
                {cv.phone ? (
                  <li className="flex items-start gap-1.5">
                    <Phone className="cv-icon text-[#0061ff] shrink-0 mt-[2px]" />
                    <span className="font-semibold">{cv.phone}</span>
                  </li>
                ) : null}
                {cv.email ? (
                  <li className="flex items-start gap-1.5">
                    <Mail className="cv-icon text-[#0061ff] shrink-0 mt-[2px]" />
                    <a href={`mailto:${cv.email}`} className="break-all font-semibold text-[#1e293b]">
                      {cv.email}
                    </a>
                  </li>
                ) : null}
                {cv.portfolioLink ? (
                  <li className="flex items-start gap-1.5">
                    <Globe className="cv-icon text-[#0061ff] shrink-0 mt-[2px]" />
                    <a
                      href={cv.portfolioLink}
                      className="break-all font-semibold text-[#0050d8]"
                    >
                      {cv.websiteLabel}
                    </a>
                  </li>
                ) : null}
                {cv.location ? (
                  <li className="flex items-start gap-1.5">
                    <MapPin className="cv-icon text-[#0061ff] shrink-0 mt-[2px]" />
                    <span>{cv.location}</span>
                  </li>
                ) : null}
              </ul>
            </section>

            {/* PENDIDIKAN */}
            {cv.sections.education && cv.education.length > 0 ? (
              <section>
                <LeftHeading>{cv.labels.education}</LeftHeading>
                <div className="cv-list-gap">
                  {cv.education.map((ed) => (
                    <div key={ed.id} className="cv-block">
                      <div className="cv-text-meta font-extrabold text-[#0050d8]">{ed.period}</div>
                      <div className="cv-text-body font-extrabold text-[#0f172a]">
                        {ed.institution}
                      </div>
                      <div className="cv-text-sub font-medium text-[#334155]">
                        {ed.degree}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* SERTIFIKASI */}
            {cv.sections.certifications && cv.certifications.length > 0 ? (
              <section>
                <LeftHeading>{cv.labels.certifications}</LeftHeading>
                <ul className="cv-list-gap-tight">
                  {cv.certifications.map((cert) => (
                    <li key={cert.id} className="cv-block">
                      <div className="cv-text-sub line-clamp-2 font-bold text-[#0f172a]">
                        {truncateClean(cert.title, 66)}
                      </div>
                      <div className="cv-text-meta text-[#64748b]">
                        {[cert.issuer, cert.year].filter(Boolean).join(' · ')}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* ORGANISASI */}
            {cv.sections.organizations && cv.organizations.length > 0 ? (
              <section>
                <LeftHeading>{cv.labels.organizations}</LeftHeading>
                <ul className="cv-list-gap-tight">
                  {cv.organizations.map((org) => (
                    <li key={org.id} className="cv-block">
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="cv-text-sub font-bold text-[#0f172a] truncate">
                          {org.organization}
                        </span>
                        <span className="cv-text-badge font-semibold text-[#64748b] shrink-0">
                          {org.period}
                        </span>
                      </div>
                      <div className="cv-text-meta text-[#475569] truncate">
                        {org.role}
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {/* KEAHLIAN & TOOLS (TANPA BAR PERSEN) */}
            {cv.sections.skills && cv.skills.length > 0 ? (
              <section>
                <LeftHeading>{cv.labels.skills}</LeftHeading>
                <div className="cv-list-gap">
                  {cv.skills.map((sk) => {
                    const tools = parseSkillItems(sk.items).slice(0, 7);
                    return (
                      <div key={sk.id} className="cv-block">
                        <div className="cv-text-meta font-extrabold text-[#0f172a] mb-0.5">
                          {sk.label}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {tools.map((tool) => (
                            <span
                              key={`${sk.id}-${tool}`}
                              className="cv-chip-pad cv-text-chip rounded-md border border-[#0f172a]/10 bg-white font-semibold text-[#1e293b]"
                            >
                              {tool}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* TAUTAN PROFIL */}
            {cv.sections.social_links && cv.socialLinks.length > 0 ? (
              <section className="pt-0.5">
                <LeftHeading>{cv.labels.socialLinks}</LeftHeading>
                <ul className="cv-list-gap-tight cv-text-meta">
                  {cv.socialLinks.map((link) => {
                    const href = safeUrl(link.url);
                    if (!href) return null;
                    return (
                      <li key={link.id} className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#0f172a] shrink-0">{link.platform}</span>
                        <a
                          href={href}
                          className="truncate text-[#0050d8] font-medium"
                        >
                          {formatShortUrl(href)}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}
          </aside>

          {/* KOLOM KANAN — mengalir rapi dari atas ke bawah tanpa ruang kosong di tengah */}
          <div className="cv-col-gap flex flex-col min-w-0">
            {/* PENGALAMAN */}
            {cv.sections.experience && cv.experiences.length > 0 ? (
              <section>
                <RightHeading accentClass="bg-[#0061ff]">{cv.labels.experience}</RightHeading>
                <div className="cv-list-gap">
                  {cv.experiences.map((ex) => {
                    const conciseLine =
                      ex.bullets.length > 0
                        ? truncateClean(ex.bullets.slice(0, 2).join(' '), 160)
                        : '';
                    return (
                      <div
                        key={ex.id}
                        className="cv-block cv-card-pad rounded-xl border border-[#0f172a]/8 bg-white"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="cv-text-item-title font-extrabold text-[#0f172a]">
                              {ex.role}
                            </h3>
                            <div className="cv-text-sub font-semibold text-[#0050d8]">
                              {ex.organization}
                              {ex.location ? (
                                <span className="text-[#64748b] font-medium"> · {ex.location}</span>
                              ) : null}
                            </div>
                          </div>
                          <span className="cv-text-badge shrink-0 rounded-full bg-[#f1f5f9] px-2 py-0.5 font-bold text-[#334155] whitespace-nowrap">
                            {ex.period}
                          </span>
                        </div>
                        {conciseLine ? (
                          <p className="cv-text-sub mt-0.5 line-clamp-3 text-[#475569]">
                            {conciseLine}
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* PROYEK PILIHAN */}
            {cv.sections.projects && cv.projects.length > 0 ? (
              <section>
                <RightHeading accentClass="bg-[#0f172a]">{cv.labels.projects}</RightHeading>
                <div className="cv-list-gap">
                  {cv.projects.map((pr) => (
                    <div
                      key={pr.id}
                      className="cv-block cv-card-pad rounded-xl border border-[#0f172a]/8 bg-[#fafbfd]"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="cv-text-item-title font-extrabold text-[#0f172a] truncate">
                          {pr.title}
                        </h3>
                        <span className="cv-text-badge shrink-0 font-bold text-[#475569] whitespace-nowrap">
                          {pr.category} · {pr.year}
                        </span>
                      </div>
                      {pr.summary ? (
                        <p className="cv-text-sub mt-0.5 line-clamp-2 text-[#475569]">
                          {truncateClean(pr.summary, 130)}
                        </p>
                      ) : null}
                      {pr.tools ? (
                        <div className="cv-text-meta mt-0.5 truncate font-semibold text-[#0050d8]">
                          {cv.labels.toolsLabel}:{' '}
                          <span className="text-[#334155] font-medium">
                            {truncateClean(pr.tools, 78)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* PENGHARGAAN & PRESTASI */}
            {cv.sections.achievements && cv.awards.length > 0 ? (
              <section>
                <RightHeading accentClass="bg-[#c6f135]">{cv.labels.achievements}</RightHeading>
                <div className="cv-list-gap-tight">
                  {cv.awards.map((ac) => (
                    <div
                      key={ac.id}
                      className="cv-block cv-card-pad-sm flex items-start justify-between gap-2 rounded-lg border border-[#0f172a]/8 bg-white"
                    >
                      <div className="min-w-0">
                        <div className="cv-text-body line-clamp-2 font-extrabold text-[#0f172a]">
                          {truncateClean(ac.title, 86)}
                        </div>
                        <div className="cv-text-meta line-clamp-2 text-[#64748b]">
                          {ac.issuer}
                          {ac.description ? ` — ${truncateClean(ac.description, 88)}` : ''}
                        </div>
                      </div>
                      {ac.year ? (
                        <span className="cv-text-badge shrink-0 rounded-full bg-[#eef4ff] px-2 py-0.5 font-bold text-[#0050d8] whitespace-nowrap">
                          {ac.year}
                        </span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {/* KEGIATAN & KONTRIBUSI */}
            {cv.sections.activities && cv.activitiesSummary ? (
              <section className="pt-0.5">
                <RightHeading accentClass="bg-[#0061ff]">{cv.labels.activities}</RightHeading>
                <div className="cv-block cv-card-pad cv-text-sub rounded-xl border border-[#0061ff]/15 bg-[#eef4ff]/60 text-[#1e293b]">
                  <p className="line-clamp-3">{cv.activitiesSummary}</p>
                </div>
              </section>
            ) : null}
          </div>
        </div>

        {/* FOOTER RINGKAS — selalu rapi di dasar kertas */}
        <footer className="cv-text-footer mt-auto pt-2 border-t border-[#0f172a]/10 flex items-center justify-between font-semibold text-[#64748b]">
          <span>{cv.fullName} · {cv.websiteLabel}</span>
          <span>Diperbarui otomatis dari portofolio</span>
        </footer>
      </div>
    </article>
  );
}
