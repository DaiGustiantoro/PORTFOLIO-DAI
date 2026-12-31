export type CvFontFamily = 'serif' | 'sans';
export type CvFontSize = '10pt' | '10.5pt' | '11pt';
export type CvLanguage = 'id' | 'en';

export interface CvSectionsVisibility {
  summary: boolean;
  education: boolean;
  experience: boolean;
  projects: boolean;
  skills: boolean;
  achievements: boolean;
  organizations?: boolean;
  certifications?: boolean;
  activities?: boolean;
  social_links?: boolean;
}

export interface CvSettings {
  // Optional overrides — empty string falls back to Profile tab data
  full_name: string;
  headline: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  portfolio_link: string;
  // Document styling
  font_family: CvFontFamily;
  font_size: CvFontSize;
  language: CvLanguage;
  show_academic_meta: boolean;
  show_photo: boolean;
  // Dedicated CV photo & editorial controls (optional for legacy JSONB rows)
  photo_url?: string | null;
  role_pill?: string;
  activities_summary?: string;
  max_experiences?: number;
  max_projects?: number;
  max_certifications?: number;
  max_awards?: number;
  max_organizations?: number;
  // Section visibility
  sections: CvSectionsVisibility;
  // Checklist filtering (null = include all items)
  selected_project_ids: string[] | null;
  selected_achievement_ids: string[] | null;
}

export interface ProfileRow {
  id: number;
  full_name: string;
  nickname: string;
  headline: string;
  nim: string;
  major: string;
  class_semester: string;
  university: string;
  location: string;
  email: string;
  whatsapp: string;
  photo_url: string | null;
  summary: string;
  cv_settings: CvSettings;
  updated_at?: string;
}

export interface ProjectRow {
  id: string;
  title: string;
  category: string;
  year: string;
  role: string;
  tools: string;
  client: string;
  summary: string;
  highlights: string[];
  image_url: string | null;
  demo_url: string | null;
  sort_order: number;
}

export interface ExperienceRow {
  id: string;
  role: string;
  organization: string;
  period: string;
  location: string;
  bullets: string[];
  sort_order: number;
}

export interface EducationRow {
  id: string;
  institution: string;
  degree: string;
  period: string;
  location: string;
  details: string[];
  sort_order: number;
}

export type AchievementStatus = 'draft' | 'published';

export interface AchievementRow {
  id: string;
  title: string;
  issuer: string;
  year: string;
  description: string;
  source_url: string | null;
  status: AchievementStatus;
}

export interface SkillGroupRow {
  id: string;
  label: string;
  items: string;
  sort_order: number;
}

export interface SocialLinkRow {
  id: string;
  platform: string;
  url: string;
  sort_order: number;
}

export interface PortfolioBundle {
  profile: ProfileRow;
  projects: ProjectRow[];
  experiences: ExperienceRow[];
  education: EducationRow[];
  achievements: AchievementRow[];
  skills_grouped: SkillGroupRow[];
  social_links: SocialLinkRow[];
}

export type SyncSource = 'supabase' | 'fallback' | 'partial';

export interface FetchPortfolioResult {
  data: PortfolioBundle;
  source: SyncSource;
  errors: string[];
}

export type {
  AboutContent,
  BokehDotItem,
  ColorGradingContent,
  ContactBriefContent,
  FaqContent,
  FaqItem,
  FetchSiteContentResult,
  FloatingLogosContent,
  FooterContent,
  GlobalNavContent,
  GradingLookBadge,
  HangingChipIconKey,
  HangingChipItem,
  HeroContent,
  HeroMetricCard,
  HeroPillarCard,
  LeadershipSummaryItem,
  NavLinkItem,
  PrincipleItem,
  SectionHeaderBlock,
  SectionHeadersContent,
  ServiceCardItem,
  SetupStripItem,
  SiteContentKey,
  SiteContentMap,
  SiteContentSource,
  SkillCardItem,
  SkillProgressBarItem,
  StatementBadgeItem,
  TeamAvatarBadge,
  ToolMarqueeItem,
  WorkflowContent,
  WorkflowStepItem,
} from './siteContent';
