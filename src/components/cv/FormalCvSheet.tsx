import { CV_FONT_STACKS, formatWhatsappDisplay, normalizeCvSettings } from '../../lib/cvSettings';
import { safeUrl } from '../../lib/supabase';
import type { PortfolioBundle } from '../../lib/types';

export interface FormalCvResolvedData {
  fullName: string;
  headline: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  portfolioLink: string;
  academicLine: string;
  photoUrl: string | null;
  showPhoto: boolean;
  fontFamily: string;
  fontSize: string;
  lang: 'id' | 'en';
  sections: {
    summary: boolean;
    education: boolean;
    experience: boolean;
    projects: boolean;
    skills: boolean;
    achievements: boolean;
  };
  labels: {
    summary: string;
    education: string;
    experience: string;
    projects: string;
    skills: string;
    achievements: string;
    toolsLabel: string;
  };
  education: PortfolioBundle['education'];
  experiences: PortfolioBundle['experiences'];
  projects: PortfolioBundle['projects'];
  skills: PortfolioBundle['skills_grouped'];
  achievements: PortfolioBundle['achievements'];
}

export function resolveFormalCvData(bundle: PortfolioBundle): FormalCvResolvedData {
  const s = normalizeCvSettings(bundle.profile.cv_settings);
  const p = bundle.profile;
  const lang = s.language;

  const fullName = s.full_name.trim() || p.full_name;
  const headline = s.headline.trim() || p.headline;
  const summary = s.summary.trim() || p.summary;
  const email = s.email.trim() || p.email;
  const phone = s.phone.trim() || formatWhatsappDisplay(p.whatsapp);
  const location = s.location.trim() || p.location;

  const fallbackSocial = bundle.social_links.find((l) =>
    /linkedin|portfolio|github|web/i.test(l.platform)
  );
  const portfolioLink = s.portfolio_link.trim() || (fallbackSocial ? safeUrl(fallbackSocial.url) : '');

  const academicParts = [p.major, p.class_semester, p.nim ? `NIM ${p.nim}` : '']
    .map((x) => x.trim())
    .filter(Boolean);
  const academicLine = s.show_academic_meta ? academicParts.join(' · ') : '';

  const allProjects = [...bundle.projects].sort((a, b) => a.sort_order - b.sort_order);
  const projects =
    s.selected_project_ids === null
      ? allProjects
      : allProjects.filter((item) => s.selected_project_ids!.includes(item.id));

  const publishedAchievements = bundle.achievements.filter((a) => a.status === 'published');
  const achievements =
    s.selected_achievement_ids === null
      ? publishedAchievements
      : publishedAchievements.filter((item) => s.selected_achievement_ids!.includes(item.id));

  const labels =
    lang === 'en'
      ? {
          summary: 'PROFESSIONAL SUMMARY',
          education: 'EDUCATION',
          experience: 'EXPERIENCE & LEADERSHIP',
          projects: 'SELECTED PROJECTS',
          skills: 'SKILLS & TOOLS',
          achievements: 'CERTIFICATIONS & ACHIEVEMENTS',
          toolsLabel: 'Tools',
        }
      : {
          summary: 'RINGKASAN PROFESIONAL',
          education: 'PENDIDIKAN',
          experience: 'PENGALAMAN & ORGANISASI',
          projects: 'KARYA & PROYEK PILIHAN',
          skills: 'KEAHLIAN & PERANGKAT',
          achievements: 'PENCAPAIAN & SERTIFIKASI',
          toolsLabel: 'Perangkat',
        };

  return {
    fullName,
    headline,
    summary,
    email,
    phone,
    location,
    portfolioLink,
    academicLine,
    photoUrl: safeUrl(p.photo_url) || null,
    showPhoto: s.show_photo,
    fontFamily: CV_FONT_STACKS[s.font_family],
    fontSize: s.font_size,
    lang,
    sections: s.sections,
    labels,
    education: [...bundle.education].sort((a, b) => a.sort_order - b.sort_order),
    experiences: [...bundle.experiences].sort((a, b) => a.sort_order - b.sort_order),
    projects,
    skills: [...bundle.skills_grouped].sort((a, b) => a.sort_order - b.sort_order),
    achievements,
  };
}

interface FormalCvSheetProps {
  bundle: PortfolioBundle;
  sheetId?: string;
  compactPreview?: boolean;
}

/**
 * Komponen CV Formal ATS-friendly:
 * - Header WAJIB rata kiri (text-align: left)
 * - Murni hitam-putih (#000 di atas #FFF), tanpa shadow/rounded/pill/ikon dekoratif
 * - Default font: 'Times New Roman', Georgia, serif (dapat diganti ke Sans Formal di /admin)
 */
export function FormalCvSheet({
  bundle,
  sheetId = 'cv-print-sheet',
  compactPreview = false,
}: FormalCvSheetProps) {
  const cv = resolveFormalCvData(bundle);
  const contactItems = [cv.email, cv.phone, cv.location, cv.portfolioLink]
    .map((x) => x.trim())
    .filter(Boolean);

  return (
    <article
      id={sheetId}
      className="cv-paper-sheet"
      style={{
        fontFamily: cv.fontFamily,
        fontSize: cv.fontSize,
        color: '#000000',
        backgroundColor: '#ffffff',
        padding: compactPreview ? '12mm 14mm' : undefined,
        minHeight: compactPreview ? 'auto' : undefined,
        border: '1px solid #d4d4d4',
        borderRadius: 0,
        boxShadow: 'none',
        textAlign: 'left',
      }}
    >
      {/* HEADER RATA KIRI */}
      <header
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '16px',
          borderBottom: '1.5px solid #000000',
          paddingBottom: '10px',
          marginBottom: '14px',
          textAlign: 'left',
        }}
      >
        <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          <h1
            style={{
              fontSize: '1.85em',
              fontWeight: 700,
              letterSpacing: '0.01em',
              lineHeight: 1.15,
              margin: 0,
              color: '#000000',
              textAlign: 'left',
            }}
          >
            {cv.fullName}
          </h1>
          {cv.headline ? (
            <p
              style={{
                fontSize: '1.05em',
                fontWeight: 400,
                margin: '4px 0 6px 0',
                color: '#111111',
                textAlign: 'left',
              }}
            >
              {cv.headline}
            </p>
          ) : null}
          {contactItems.length > 0 ? (
            <p
              style={{
                fontSize: '0.88em',
                margin: 0,
                lineHeight: 1.45,
                color: '#222222',
                textAlign: 'left',
                wordBreak: 'break-word',
              }}
            >
              {contactItems.join('  |  ')}
            </p>
          ) : null}
          {cv.academicLine ? (
            <p
              style={{
                fontSize: '0.86em',
                margin: '3px 0 0 0',
                color: '#333333',
                textAlign: 'left',
              }}
            >
              {cv.academicLine}
            </p>
          ) : null}
        </div>

        {cv.showPhoto && cv.photoUrl ? (
          <img
            src={cv.photoUrl}
            alt={cv.fullName}
            style={{
              width: '26mm',
              height: '34mm',
              objectFit: 'cover',
              border: '1px solid #000000',
              borderRadius: 0,
              flexShrink: 0,
            }}
          />
        ) : null}
      </header>

      {/* RINGKASAN PROFESIONAL */}
      {cv.sections.summary && cv.summary ? (
        <section style={{ marginBottom: '13px', textAlign: 'left' }}>
          <h2 style={sectionHeadingStyle}>{cv.labels.summary}</h2>
          <p
            style={{
              margin: 0,
              lineHeight: 1.48,
              color: '#111111',
              textAlign: 'left',
            }}
          >
            {cv.summary}
          </p>
        </section>
      ) : null}

      {/* PENDIDIKAN */}
      {cv.sections.education && cv.education.length > 0 ? (
        <section style={{ marginBottom: '13px', textAlign: 'left' }}>
          <h2 style={sectionHeadingStyle}>{cv.labels.education}</h2>
          {cv.education.map((ed) => (
            <div key={ed.id} className="cv-block" style={{ marginBottom: '9px' }}>
              <div style={rowHeaderStyle}>
                <strong style={{ fontWeight: 700, fontSize: '1em', color: '#000000' }}>
                  {ed.institution}
                </strong>
                <span style={{ fontSize: '0.9em', color: '#222222', whiteSpace: 'nowrap' }}>
                  {ed.period}
                </span>
              </div>
              <div style={{ ...rowHeaderStyle, fontStyle: 'italic', marginTop: '1px' }}>
                <span style={{ fontSize: '0.94em', color: '#111111' }}>{ed.degree}</span>
                <span style={{ fontSize: '0.88em', color: '#333333' }}>{ed.location}</span>
              </div>
              {ed.details.length > 0 ? (
                <ul style={bulletListStyle}>
                  {ed.details.map((line, i) => (
                    <li key={i} style={{ marginBottom: '2px' }}>
                      {line}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {/* PENGALAMAN & ORGANISASI */}
      {cv.sections.experience && cv.experiences.length > 0 ? (
        <section style={{ marginBottom: '13px', textAlign: 'left' }}>
          <h2 style={sectionHeadingStyle}>{cv.labels.experience}</h2>
          {cv.experiences.map((ex) => (
            <div key={ex.id} className="cv-block" style={{ marginBottom: '10px' }}>
              <div style={rowHeaderStyle}>
                <strong style={{ fontWeight: 700, fontSize: '1em', color: '#000000' }}>
                  {ex.role}
                </strong>
                <span style={{ fontSize: '0.9em', color: '#222222', whiteSpace: 'nowrap' }}>
                  {ex.period}
                </span>
              </div>
              <div style={{ ...rowHeaderStyle, fontStyle: 'italic', marginTop: '1px' }}>
                <span style={{ fontSize: '0.94em', color: '#111111' }}>{ex.organization}</span>
                <span style={{ fontSize: '0.88em', color: '#333333' }}>{ex.location}</span>
              </div>
              {ex.bullets.length > 0 ? (
                <ul style={bulletListStyle}>
                  {ex.bullets.map((b, i) => (
                    <li key={i} style={{ marginBottom: '2px' }}>
                      {b}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {/* KARYA & PROYEK PILIHAN */}
      {cv.sections.projects && cv.projects.length > 0 ? (
        <section style={{ marginBottom: '13px', textAlign: 'left' }}>
          <h2 style={sectionHeadingStyle}>{cv.labels.projects}</h2>
          {cv.projects.map((pr) => (
            <div key={pr.id} className="cv-block" style={{ marginBottom: '8px' }}>
              <div style={rowHeaderStyle}>
                <strong style={{ fontWeight: 700, fontSize: '0.98em', color: '#000000' }}>
                  {pr.title}
                  {pr.role ? (
                    <span style={{ fontWeight: 400, fontStyle: 'italic' }}> — {pr.role}</span>
                  ) : null}
                </strong>
                <span style={{ fontSize: '0.88em', color: '#222222', whiteSpace: 'nowrap' }}>
                  {pr.year}
                </span>
              </div>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.93em', lineHeight: 1.4, color: '#111111' }}>
                {pr.summary}
              </p>
              {pr.tools ? (
                <p style={{ margin: '1px 0 0 0', fontSize: '0.86em', color: '#333333' }}>
                  <strong>{cv.labels.toolsLabel}:</strong> {pr.tools}
                </p>
              ) : null}
            </div>
          ))}
        </section>
      ) : null}

      {/* KEAHLIAN & PERANGKAT */}
      {cv.sections.skills && cv.skills.length > 0 ? (
        <section style={{ marginBottom: '13px', textAlign: 'left' }}>
          <h2 style={sectionHeadingStyle}>{cv.labels.skills}</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {cv.skills.map((sk) => (
              <p key={sk.id} className="cv-block" style={{ margin: 0, fontSize: '0.94em', lineHeight: 1.42 }}>
                <strong style={{ fontWeight: 700, color: '#000000' }}>{sk.label}:</strong>{' '}
                <span style={{ color: '#111111' }}>{sk.items}</span>
              </p>
            ))}
          </div>
        </section>
      ) : null}

      {/* PENCAPAIAN & SERTIFIKASI */}
      {cv.sections.achievements && cv.achievements.length > 0 ? (
        <section style={{ marginBottom: '4px', textAlign: 'left' }}>
          <h2 style={sectionHeadingStyle}>{cv.labels.achievements}</h2>
          <ul style={{ ...bulletListStyle, marginTop: '4px' }}>
            {cv.achievements.map((ac) => (
              <li key={ac.id} className="cv-block" style={{ marginBottom: '4px' }}>
                <strong style={{ fontWeight: 700, color: '#000000' }}>{ac.title}</strong>
                {ac.issuer ? ` — ${ac.issuer}` : ''}
                {ac.year ? ` (${ac.year})` : ''}
                {ac.description ? `. ${ac.description}` : ''}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

const sectionHeadingStyle: React.CSSProperties = {
  fontSize: '0.94em',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: '#000000',
  borderBottom: '1px solid #222222',
  paddingBottom: '2px',
  margin: '0 0 7px 0',
  textAlign: 'left',
};

const rowHeaderStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'baseline',
  gap: '12px',
  textAlign: 'left',
};

const bulletListStyle: React.CSSProperties = {
  margin: '3px 0 0 0',
  paddingLeft: '18px',
  fontSize: '0.93em',
  lineHeight: 1.4,
  color: '#111111',
  textAlign: 'left',
  listStyleType: 'disc',
};
