import {
  DEFAULT_WA_BODY_TEMPLATE,
  DEFAULT_WA_CLOSING,
  DEFAULT_WA_OPENING,
  KEPERLUAN_OPTIONS,
} from './contactBriefHelpers';
import {
  FAQ_ITEMS,
  GRADING_PRESETS,
  PRINCIPLES_LIST,
  ROLE_WORDS,
  SERVICES_LIST,
  SETUP_STRIP,
  TIMELINE_TRACKS,
  TOOL_MARQUEE_ITEMS,
  WORKFLOW_STEPS,
  type GradingPreset,
  type TimelineTrack,
} from './portfolioContent';
import { isValidImageFile, safeUrl, supabase } from './supabase';
import { MEDIA_BUCKET } from './supabaseConfig';

/* ==================== KEY DEFINITIONS ==================== */

export const SITE_CONTENT_KEYS = [
  'global_nav',
  'hero',
  'floating_logos',
  'color_grading',
  'section_headers',
  'workflow',
  'about',
  'faq',
  'contact_brief',
  'footer',
] as const;

export type SiteContentKey = (typeof SITE_CONTENT_KEYS)[number];

/* ==================== SCHEMA TYPES ==================== */

export interface NavLinkItem {
  href: string;
  label: string;
  enabled?: boolean;
}

export interface GlobalNavContent {
  document_title: string;
  nav_links: NavLinkItem[];
  cv_button_label: string;
  mobile_menu_aria_label: string;
  brand_initial: string;
  brand_bg_color: string;
  brand_dot_color: string;
  brand_name_override: string;
  logo_image_url: string | null;
}

export interface HeroPillarCard {
  id: string;
  icon_key: string;
  title: string;
  sub: string;
  accent: string;
  tint: string;
  spot: string;
}

export interface HeroMetricCard {
  id: string;
  value_source: 'projects_count' | 'achievements_count' | 'experiences_count' | 'tools_count' | 'static';
  static_value: number;
  suffix: string;
  title: string;
  desc: string;
  spot: string;
}

export interface HeroContent {
  status_label: string;
  status_text: string;
  greeting_prefix: string;
  headline_line1_override: string;
  headline_line2_prefix: string;
  headline_highlight: string;
  subtitle_connector: string;
  role_words: string[];
  subtitle_university_prefix: string;
  subtitle_suffix: string;
  cta_primary_label: string;
  cta_primary_href: string;
  cta_cv_label: string;
  cta_secondary_label: string;
  cta_secondary_href: string;
  meta_certification_label: string;
  pillar_cards: HeroPillarCard[];
  statement_prefix: string;
  statement_middle_1: string;
  statement_middle_2: string;
  statement_middle_3: string;
  statement_suffix: string;
  statement_desc: string;
  metrics: HeroMetricCard[];
  kinetic_ticker_1: string[];
}

export type HangingChipIconKey = string;

export interface HangingChipItem {
  id: string;
  label: string;
  xPct: number;
  restY: number;
  depth: number;
  gradient: string;
  color: string;
  darkText?: boolean;
  icon_key: HangingChipIconKey;
  image_url: string | null;
  enabled: boolean;
}

export interface BokehDotItem {
  id?: string;
  label?: string;
  l: string;
  t: string;
  s: number;
  c: string;
  d: number;
  enabled?: boolean;
  image_url?: string | null;
}

export interface StatementBadgeItem {
  id: string;
  label: string;
  icon_key: string;
  image_url: string | null;
  bg: string;
  color: string;
  enabled: boolean;
}

export interface ToolMarqueeItem {
  name: string;
  color: string;
  darkText?: boolean;
  icon_key?: string;
  image_url?: string | null;
  enabled?: boolean;
}

export interface FloatingLogosContent {
  enabled: boolean;
  hanging_chips_enabled: boolean;
  hanging_chips: HangingChipItem[];
  hero_bokeh_dots: BokehDotItem[];
  statement_badges: StatementBadgeItem[];
  tool_marquee_enabled: boolean;
  tool_marquee_items: ToolMarqueeItem[];
  kinetic_ticker_2: string[];
}

export interface ColorGradingContent {
  enabled: boolean;
  section_num: string;
  section_tag: string;
  heading_prefix: string;
  heading_highlight: string;
  description: string;
  raw_badge_label: string;
  slider_aria_label: string;
  sample_image_url: string | null;
  presets: GradingPreset[];
  timeline_play_label: string;
  timeline_pause_label: string;
  timeline_hint: string;
  timeline_tracks: TimelineTrack[];
}

export interface SectionHeaderBlock {
  num: string;
  tag: string;
  heading_prefix: string;
  heading_highlight: string;
  heading_suffix: string;
  description: string;
}

export interface ToolIconOverrideItem {
  tool_name: string;
  icon_url: string | null;
}

export interface SectionHeadersContent {
  karya: SectionHeaderBlock;
  karya_filter_all_label: string;
  karya_detail_label: string;
  karya_empty_text: string;
  keahlian: SectionHeaderBlock;
  keahlian_creative_bars_title: string;
  keahlian_tech_bars_title: string;
  keahlian_tool_icons: ToolIconOverrideItem[];
  alur: SectionHeaderBlock;
  layanan: SectionHeaderBlock;
  layanan_eta_prefix: string;
  pengalaman: SectionHeaderBlock;
  pengalaman_empty_text: string;
  pencapaian: SectionHeaderBlock;
  pencapaian_source_label: string;
  pencapaian_empty_text: string;
  tentang: SectionHeaderBlock;
  faq: SectionHeaderBlock;
  kontak: SectionHeaderBlock;
}

export interface SkillProgressBarItem {
  label: string;
  pct: number;
  color: string;
}

export interface SkillCardItem {
  id: string;
  title: string;
  badge: string;
  tools_label: 'Tools' | 'Fokus';
  tools: string;
  evidence: string;
  color: string;
}

export interface GradingLookBadge {
  tag: string;
  name: string;
  bg: string;
}

export interface WorkflowStepItem {
  num: string;
  color: string;
  title: string;
  desc: string;
  output: string;
  icon_key?: string;
  image_url?: string | null;
  enabled?: boolean;
}

export interface ServiceCardItem {
  id: string;
  color: string;
  title: string;
  desc: string;
  points: string[];
  eta: string;
  label: string;
}

export interface WorkflowContent {
  header: SectionHeaderBlock;
  steps: WorkflowStepItem[];
  note_text: string;
  cta_label: string;
  cta_href: string;
  services: ServiceCardItem[];
  services_cta_label: string;
  creative_bento_title: string;
  creative_bento_desc: string;
  creative_bento_tags: string[];
  caption_example_label: string;
  caption_example_text: string;
  caption_example_hashtag: string;
  grading_bento_title: string;
  grading_bento_desc: string;
  grading_bento_looks: GradingLookBadge[];
  three_d_bento_title: string;
  three_d_bento_desc: string;
  three_d_bento_bars: number[];
  design_bento_title: string;
  design_bento_desc: string;
  design_bento_tags: string[];
  web_bento_title: string;
  web_bento_desc: string;
  web_bento_tags: string[];
  skill_cards_title: string;
  skill_cards: SkillCardItem[];
  creative_bars_title: string;
  creative_bars: SkillProgressBarItem[];
  tech_bars_title: string;
  tech_bars: SkillProgressBarItem[];
}

export interface LeadershipSummaryItem {
  k: string;
  v: string;
}

export interface TeamAvatarBadge {
  t: string;
  bg: string;
}

export interface SetupStripItem {
  kicker: string;
  title: string;
  items: string[];
}

export interface PrincipleItem {
  color: string;
  quote: string;
  title: string;
  sub: string;
}

export interface AboutContent {
  header: SectionHeaderBlock;
  extra_paragraphs: string[];
  photo_url: string | null;
  cv_button_label: string;
  copy_profile_label: string;
  profile_field_labels: {
    nickname: string;
    nim: string;
    major: string;
    class_semester: string;
    university: string;
    location: string;
  };
  leadership_summary_items: LeadershipSummaryItem[];
  leadership_team_label: string;
  leadership_team_badges: TeamAvatarBadge[];
  leadership_team_caption: string;
  setup_strip: SetupStripItem[];
  principles: PrincipleItem[];
}

export interface FaqItem {
  q: string;
  a: string;
  enabled?: boolean;
}

export interface FaqContent {
  header: SectionHeaderBlock;
  items: FaqItem[];
}

export interface BriefOptionItem {
  id: string;
  label: string;
  enabled: boolean;
}

export interface ContactSocialLinkItem {
  id: string;
  platform: string;
  handle: string;
  url: string;
  icon_key: string;
  image_url: string | null;
  enabled: boolean;
}

export interface ContactBriefFieldLabels {
  step_badge_prefix: string;
  service_label: string;
  service_hint: string;
  service_other_placeholder: string;
  service_error: string;
  purpose_label: string;
  deliverable_label: string;
  deliverable_hint: string;
  deliverable_other_placeholder: string;
  volume_label: string;
  volume_placeholder: string;
  budget_label: string;
  budget_note_placeholder: string;
  deadline_label: string;
  target_date_label: string;
  coordination_label: string;
  sender_name_label: string;
  sender_name_placeholder: string;
  sender_name_error: string;
  brand_label: string;
  brand_placeholder: string;
  reply_contact_label: string;
  reply_contact_placeholder: string;
  project_title_label: string;
  project_title_placeholder: string;
  project_title_error: string;
  detail_label: string;
  detail_placeholder: string;
  reference_label: string;
  reference_placeholder: string;
  prev_button_label: string;
  next_button_label: string;
  ready_hint_label: string;
  empty_options_text: string;
}

export interface ContactBriefContent {
  whatsapp_override: string;
  email_override: string;
  location_override: string;
  email_card_label: string;
  email_send_label: string;
  whatsapp_card_label: string;
  whatsapp_chat_label: string;
  location_card_label: string;
  show_availability_badge: boolean;
  availability_badge: string;
  availability_dot_color: string;
  copy_button_label: string;
  builder_title: string;
  builder_subtitle: string;
  step_labels: [string, string, string];
  field_labels: ContactBriefFieldLabels;
  show_budget_section: boolean;
  service_items: BriefOptionItem[];
  purpose_items: BriefOptionItem[];
  keperluan_items: BriefOptionItem[];
  deliverable_items: BriefOptionItem[];
  budget_items: BriefOptionItem[];
  deadline_items: BriefOptionItem[];
  coordination_items: BriefOptionItem[];
  service_options: string[];
  purpose_options: string[];
  keperluan_options: string[];
  deliverable_options: string[];
  budget_options: string[];
  deadline_options: string[];
  coordination_options: string[];
  wa_opening: string;
  wa_body_template: string;
  wa_closing: string;
  preview_title: string;
  preview_badge: string;
  send_wa_label: string;
  send_email_label: string;
  copy_brief_label: string;
  use_custom_social_links: boolean;
  social_links: ContactSocialLinkItem[];
}

export interface FooterContent {
  follow_global_brand: boolean;
  brand_name_override: string;
  tagline: string;
  logo_image_url: string | null;
  quick_links_follow_nav: boolean;
  quick_links: NavLinkItem[];
  social_links_follow_contact: boolean;
  social_links: ContactSocialLinkItem[];
  show_admin_link: boolean;
  admin_link_label: string;
  copyright_template: string;
  note_text: string;
  show_back_to_top: boolean;
  back_to_top_label: string;
  project_modal_cv_label: string;
  project_modal_open_label: string;
  project_modal_close_label: string;
  cv_modal_title: string;
  cv_modal_subtitle: string;
}

export interface SiteContentMap {
  global_nav: GlobalNavContent;
  hero: HeroContent;
  floating_logos: FloatingLogosContent;
  color_grading: ColorGradingContent;
  section_headers: SectionHeadersContent;
  workflow: WorkflowContent;
  about: AboutContent;
  faq: FaqContent;
  contact_brief: ContactBriefContent;
  footer: FooterContent;
}

export type SiteContentSource = 'supabase' | 'partial' | 'fallback';

export interface FetchSiteContentResult {
  data: SiteContentMap;
  source: SiteContentSource;
  loadedKeys: SiteContentKey[];
  errors: string[];
}

/* ==================== EXACT DEFAULTS (MATCH CURRENT LIVE UI) ==================== */

export const DEFAULT_SKILL_CARDS: SkillCardItem[] = [
  {
    id: 'skill-3d',
    title: '3D Modeling & Animation',
    badge: 'Tersertifikasi BNSP',
    tools_label: 'Tools',
    tools: 'Blender',
    evidence:
      'Animasi dokumenter 3D Sukarjo Wiryopranoto & Benteng Pendem Cilacap; pion board game low-poly budaya Banyumas (Ebeg & Lengger).',
    color: '#6c5cff',
  },
  {
    id: 'skill-graphic',
    title: 'Desain Grafis & Ilustrasi',
    badge: 'Praktisi Aktif',
    tools_label: 'Tools',
    tools: 'Adobe Illustrator, Adobe Photoshop, Affinity Designer, Canva',
    evidence:
      'Identitas visual & materi promosi UKM Intermedia serta IITC 2025; Juara 2 Lomba Ilustrasi Komik Strip (6 panel monokrom indie).',
    color: '#ff6a00',
  },
  {
    id: 'skill-uiux',
    title: 'UI/UX Design',
    badge: 'Praktisi Aktif',
    tools_label: 'Tools',
    tools: 'Figma',
    evidence: 'Desain antarmuka dan prototipe aplikasi mobile & web.',
    color: '#0061ff',
  },
  {
    id: 'skill-web',
    title: 'Web & App Development',
    badge: 'Junior Web Developer',
    tools_label: 'Tools',
    tools: 'Next.js, Node.js, Express, Supabase, Flutter',
    evidence:
      'Web portofolio & CMS admin (gustiantoro.my.id), Portal Digital Desa Blimbing, web pengingat jadwal otomatis via WhatsApp, dan aplikasi kasir CrispyPoint (C# WinForms & SQL Server).',
    color: '#0fbf5f',
  },
  {
    id: 'skill-video',
    title: 'Video Editing & Dokumentasi',
    badge: 'Dasar–Menengah',
    tools_label: 'Tools',
    tools: 'Adobe Premiere Pro, CapCut',
    evidence:
      'Editing film pendek, video dokumentasi, dan konten promosi kegiatan kampus maupun organisasi.',
    color: '#e11d48',
  },
  {
    id: 'skill-collab',
    title: 'Kolaborasi & Manajemen Kreatif',
    badge: 'Tim Kreatif & Koordinator',
    tools_label: 'Fokus',
    tools: 'Koordinasi tim, branding, presentasi & validasi pasar',
    evidence:
      'Tim Anyami (P2MW Universitas Amikom Purwokerto) — Juara Harapan 1 Kategori Industri Kreatif, Seni, dan Budaya (Tahapan Bertumbuh) di KMI EXPO XVII 2026 (Circular Craft Berbasis Hilirisasi Lidi Kelapa) & Best Market Validation di Innovation Venture Competition 2026; Divisi Multimedia UKM Intermedia.',
    color: '#0bb5a0',
  },
];

const DEFAULT_NAV_LINKS: NavLinkItem[] = [
  { href: '#karya', label: 'Karya', enabled: true },
  { href: '#keahlian', label: 'Keahlian', enabled: true },
  { href: '#alur', label: 'Alur', enabled: true },
  { href: '#pengalaman', label: 'Pengalaman', enabled: true },
  { href: '#pencapaian', label: 'Pencapaian', enabled: true },
  { href: '#tentang', label: 'Tentang', enabled: true },
  { href: '#faq', label: 'FAQ', enabled: true },
  { href: '#kontak', label: 'Kontak', enabled: true },
];

export const DEFAULT_SITE_CONTENT: SiteContentMap = {
  global_nav: {
    document_title: "Da'i Gustiantoro — Portofolio Kreatif & Teknologi",
    nav_links: DEFAULT_NAV_LINKS,
    cv_button_label: 'CV Formal',
    mobile_menu_aria_label: 'Buka menu navigasi',
    brand_initial: '',
    brand_bg_color: '#101114',
    brand_dot_color: '#c6f135',
    brand_name_override: '',
    logo_image_url: null,
  },

  hero: {
    status_label: 'Portofolio',
    status_text: 'Terbuka untuk kolaborasi & magang kreatif-IT',
    greeting_prefix: 'Halo, aku',
    headline_line1_override: '',
    headline_line2_prefix: 'Aku bikin karya yang',
    headline_highlight: 'dilihat & diingat.',
    subtitle_connector: 'aktif sebagai',
    role_words: [...ROLE_WORDS],
    subtitle_university_prefix: 'mahasiswa Teknologi Informasi',
    subtitle_suffix:
      'dan Koordinator Content Creator UKM INTERMEDIA 2025/2026.',
    cta_primary_label: 'Lihat Karya Pilihan',
    cta_primary_href: '#karya',
    cta_cv_label: 'Unduh CV Formal',
    cta_secondary_label: 'Hubungi Aku',
    cta_secondary_href: '#kontak',
    meta_certification_label: 'BNSP 3D Animation Certified',
    pillar_cards: [
      {
        id: 'video',
        icon_key: 'video',
        title: 'Videografi & Grading',
        sub: 'Shoot, edit & after movie',
        accent: '#ff6a00',
        tint: '#ffd9c2',
        spot: 'rgba(255,106,0,0.16)',
      },
      {
        id: '3d',
        icon_key: 'box',
        title: '3D & Animasi',
        sub: 'Blender low-poly & film',
        accent: '#6c5cff',
        tint: '#ded8ff',
        spot: 'rgba(108,92,255,0.16)',
      },
      {
        id: 'design',
        icon_key: 'layers',
        title: 'Desain & UI/UX',
        sub: 'Poster, feed & Figma',
        accent: '#0061ff',
        tint: '#cfe5ff',
        spot: 'rgba(0,97,255,0.16)',
      },
      {
        id: 'web',
        icon_key: 'code',
        title: 'Web & Interaktif',
        sub: 'React, app & game 3D',
        accent: '#0fbf5f',
        tint: '#d5f7e3',
        spot: 'rgba(15,191,95,0.16)',
      },
    ],
    statement_prefix: 'adalah kreator',
    statement_middle_1: 'yang menggabungkan visual, cerita',
    statement_middle_2: 'dan teknologi',
    statement_middle_3: 'dalam satu karya yang rapi.',
    statement_suffix: '',
    statement_desc:
      'Dari ruang organisasi kampus, produksi animasi 3D sejarah, proyek video UMKM di lapangan, sampai aplikasi web dan game browser — setiap proyek dijalankan dengan struktur yang terukur: riset, konsep, eksekusi, dan publikasi tepat waktu.',
    metrics: [
      {
        id: 'projects',
        value_source: 'projects_count',
        static_value: 9,
        suffix: '',
        title: 'Proyek & Karya Utama',
        desc: 'Video, 3D animasi, branding acara, desain feed, hingga aplikasi web.',
        spot: 'rgba(0,97,255,0.12)',
      },
      {
        id: 'achievements',
        value_source: 'achievements_count',
        static_value: 3,
        suffix: '',
        title: 'Sertifikasi & Prestasi',
        desc: 'BNSP 3D Animation, Cisco Networking, dan Juara 2 Komik Strip.',
        spot: 'rgba(255,106,0,0.12)',
      },
      {
        id: 'coordinator',
        value_source: 'experiences_count',
        static_value: 3,
        suffix: '',
        title: 'Pengalaman & Peran',
        desc: 'Riwayat organisasi, peran koordinator, dan kolaborasi proyek.',
        spot: 'rgba(108,92,255,0.12)',
      },
      {
        id: 'tools',
        value_source: 'tools_count',
        static_value: 10,
        suffix: '',
        title: 'Tools Kreatif & Dev',
        desc: 'Blender, Premiere Pro, CapCut, Illustrator, Photoshop, Figma, GitHub & Docker.',
        spot: 'rgba(15,191,95,0.12)',
      },
    ],
    kinetic_ticker_1: [
      'Videografi & After Movie',
      'Color Grading Sinematik',
      'Animasi 3D Blender',
      'Desain Poster & Feed IG',
      'UI/UX Figma',
      'Web & Game Interaktif',
    ],
  },

  floating_logos: {
    enabled: true,
    hanging_chips_enabled: true,
    hanging_chips: [
      {
        id: 'dslr',
        label: 'Ikon Kamera DSLR interaktif',
        xPct: 0.058,
        restY: 268,
        depth: 18,
        gradient: 'linear-gradient(145deg,#ff852e,#e85600)',
        color: '#ff6a00',
        icon_key: 'camera',
        image_url: null,
        enabled: true,
      },
      {
        id: 'aperture',
        label: 'Ikon Aperture Lensa interaktif',
        xPct: 0.14,
        restY: 132,
        depth: 26,
        gradient: 'linear-gradient(145deg,#2a2c36,#101116)',
        color: '#15161a',
        icon_key: 'aperture',
        image_url: null,
        enabled: true,
      },
      {
        id: 'sliders',
        label: 'Ikon Color Grading Sliders interaktif',
        xPct: 0.105,
        restY: 416,
        depth: 13,
        gradient: 'linear-gradient(145deg,#23d673,#079e4d)',
        color: '#0fbf5f',
        icon_key: 'sliders',
        image_url: null,
        enabled: true,
      },
      {
        id: 'clapper',
        label: 'Ikon Film Clapperboard interaktif',
        xPct: 0.86,
        restY: 122,
        depth: 24,
        gradient: 'linear-gradient(145deg,#8577ff,#5341f0)',
        color: '#6c5cff',
        icon_key: 'clapperboard',
        image_url: null,
        enabled: true,
      },
      {
        id: 'scissors',
        label: 'Ikon Editing Scissors interaktif',
        xPct: 0.93,
        restY: 244,
        depth: 20,
        gradient: 'linear-gradient(145deg,#1fd1ba,#068f7d)',
        color: '#0bb5a0',
        icon_key: 'scissors',
        image_url: null,
        enabled: true,
      },
      {
        id: 'crop',
        label: 'Ikon Crop Komposisi interaktif',
        xPct: 0.945,
        restY: 382,
        depth: 15,
        gradient: 'linear-gradient(145deg,#2b7dff,#004ed1)',
        color: '#0061ff',
        icon_key: 'crop',
        image_url: null,
        enabled: true,
      },
      {
        id: 'keyframe',
        label: 'Ikon Keyframe Motion interaktif',
        xPct: 0.885,
        restY: 476,
        depth: 11,
        gradient: 'linear-gradient(145deg,#d6ff4d,#a9dc00)',
        color: '#a8d80f',
        darkText: true,
        icon_key: 'diamond',
        image_url: null,
        enabled: true,
      },
    ],
    hero_bokeh_dots: [
      { id: 'bokeh-1', label: 'Bokeh Biru Kiri Atas', l: '22%', t: '24%', s: 12, c: '#0061ff', d: 0, enabled: true, image_url: null },
      { id: 'bokeh-2', label: 'Bokeh Lime Kanan Atas', l: '74%', t: '20%', s: 10, c: '#c6f135', d: 1.2, enabled: true, image_url: null },
      { id: 'bokeh-3', label: 'Bokeh Oranye Kiri Bawah', l: '28%', t: '72%', s: 14, c: '#ff6a00', d: 0.7, enabled: true, image_url: null },
      { id: 'bokeh-4', label: 'Bokeh Ungu Kanan Bawah', l: '72%', t: '68%', s: 11, c: '#6c5cff', d: 1.8, enabled: true, image_url: null },
    ],
    statement_badges: [
      { id: 'st-video', label: 'Badge Video', icon_key: 'video', image_url: null, bg: '#0061ff', color: '#ffffff', enabled: true },
      { id: 'st-3d', label: 'Badge 3D', icon_key: 'box', image_url: null, bg: '#101114', color: '#ffffff', enabled: true },
      { id: 'st-story', label: 'Badge Cerita', icon_key: 'pentool', image_url: null, bg: '#c6f135', color: '#142006', enabled: true },
      { id: 'st-tech', label: 'Badge Teknologi', icon_key: 'code', image_url: null, bg: '#0fbf5f', color: '#ffffff', enabled: true },
    ],
    tool_marquee_enabled: true,
    tool_marquee_items: TOOL_MARQUEE_ITEMS.map((item) => ({
      name: item.name,
      color: item.color,
      darkText: item.darkText,
      icon_key: '',
      image_url: null,
      enabled: true,
    })),
    kinetic_ticker_2: [
      'Riset & Konsep',
      'Produksi Rapi',
      'Revisi Terarah',
      'Deadline Tepat Waktu',
      'Siap Kolaborasi',
      'Purwokerto & Remote',
    ],
  },

  color_grading: {
    enabled: true,
    section_num: '1B',
    section_tag: 'Lab Color Grading',
    heading_prefix: 'Geser & rasakan beda',
    heading_highlight: 'before & after.',
    description:
      'Simulasi langsung pendekatan color grading untuk footage lapangan UMKM, alam terbuka, hingga after movie acara kampus.',
    raw_badge_label: 'RAW / LOG',
    slider_aria_label: 'Geser perbandingan sebelum dan sesudah color grading',
    sample_image_url: null,
    presets: GRADING_PRESETS.map((p) => ({
      ...p,
      enabled: true,
      beforeBadge: 'RAW / LOG',
      beforeImage: null,
      afterImage: null,
      showScope: true,
      scopeColor: p.color,
      metrics: p.metrics.map((m) => ({ ...m })),
      scope: [...p.scope],
    })),
    timeline_play_label: 'Putar Timeline',
    timeline_pause_label: 'Jeda Timeline',
    timeline_hint: 'Klik klip warna untuk bedah teknik di balik layar',
    timeline_tracks: TIMELINE_TRACKS.map((tr) => ({
      track: tr.track,
      clips: tr.clips.map((c) => ({ ...c })),
    })),
  },

  section_headers: {
    karya: {
      num: '1',
      tag: 'Karya Pilihan',
      heading_prefix: 'Semua karya, satu',
      heading_highlight: 'panel rapi.',
      heading_suffix: '',
      description:
        'Kumpulan proyek representatif lintas disiplin. Klik kartu mana saja untuk membaca detail proses, peran, dan tools yang digunakan.',
    },
    karya_filter_all_label: 'Semua',
    karya_detail_label: 'Detail',
    karya_empty_text: 'Belum ada karya pada kategori ini.',
    keahlian: {
      num: '2',
      tag: 'Keahlian & Tools',
      heading_prefix: 'Satu kreator, banyak',
      heading_highlight: 'senjata.',
      heading_suffix: '',
      description:
        'Mulai dari merumuskan ide dan konsep, produksi visual 2D/3D, sampai merakit antarmuka web — tiap tahap dikerjakan rapi dan terukur.',
    },
    keahlian_creative_bars_title: 'Keahlian, Tools & Bukti Karya',
    keahlian_tech_bars_title: 'Ringkasan Kategori Keahlian',
    keahlian_tool_icons: [],
    alur: {
      num: '3',
      tag: 'Alur Kerja',
      heading_prefix: 'Cara kerja yang',
      heading_highlight: 'terstruktur',
      heading_suffix: 'dari ide ke tayang.',
      description:
        'Setiap proyek mengikuti empat tahapan jelas agar hasil rapi dan bebas revisi berlarut.',
    },
    layanan: {
      num: '3B',
      tag: 'Layanan',
      heading_prefix: 'Transparan dari',
      heading_highlight: 'lingkup sampai hasil.',
      heading_suffix: '',
      description:
        'Gambaran layanan yang biasa aku kerjakan. Kalau mau ngobrol lebih lanjut, langsung aja lanjut ke bagian Kontak di bawah.',
    },
    layanan_eta_prefix: 'Est.',
    pengalaman: {
      num: '4',
      tag: 'Pengalaman & Pendidikan',
      heading_prefix: 'Memimpin tim kreatif, bukan cuma bikin konten.',
      heading_highlight: '',
      heading_suffix: '',
      description: '',
    },
    pengalaman_empty_text: 'Belum ada data pengalaman yang ditampilkan.',
    pencapaian: {
      num: '5',
      tag: 'Pencapaian & Sertifikasi',
      heading_prefix: 'Validasi kompetensi &',
      heading_highlight: 'prestasi nyata.',
      heading_suffix: '',
      description:
        'Sertifikasi resmi dan penghargaan kompetisi yang otomatis terhubung ke CV Formal.',
    },
    pencapaian_source_label: 'Lihat bukti / sumber',
    pencapaian_empty_text: 'Belum ada pencapaian yang dipublikasikan.',
    tentang: {
      num: '6',
      tag: 'Tentang Aku',
      heading_prefix: 'Mahasiswa TI yang jatuh cinta pada',
      heading_highlight: 'visual & cerita.',
      heading_suffix: '',
      description: '',
    },
    faq: {
      num: '7',
      tag: 'FAQ',
      heading_prefix: 'Sering ditanyakan',
      heading_highlight: '',
      heading_suffix: '',
      description:
        'Jawaban singkat seputar latar belakang, layanan kolaborasi, dan sistem portofolio ini.',
    },
    kontak: {
      num: '8',
      tag: 'Hubungi Aku',
      heading_prefix: 'Punya ide, acara, atau proyek seru yang mau',
      heading_highlight: 'diobrolin bareng?',
      heading_suffix: '',
      description:
        'Langsung sapa aku lewat Email, WhatsApp, atau isi form singkat di bawah ini — santai aja, ceritain keperluanmu dulu.',
    },
  },

  workflow: {
    header: {
      num: '3',
      tag: 'Alur Kerja',
      heading_prefix: 'Cara kerja yang',
      heading_highlight: 'terstruktur',
      heading_suffix: 'dari ide ke tayang.',
      description:
        'Setiap proyek mengikuti empat tahapan jelas agar hasil rapi dan bebas revisi berlarut.',
    },
    steps: WORKFLOW_STEPS.map((st) => ({
      ...st,
      icon_key: '',
      image_url: null,
      enabled: true,
    })),
    note_text: '',
    cta_label: '',
    cta_href: '#kontak',
    services: SERVICES_LIST.map((sv) => ({ ...sv, points: [...sv.points] })),
    services_cta_label: 'Hubungi Aku →',
    creative_bento_title: 'Content Creation & Manajemen Produksi',
    creative_bento_desc:
      'Merancang strategi konten organisasi dan brand dari nol: menentukan angle cerita, menyusun kalender editorial, membuat naskah caption, dan mengarahkan tim kreatif, teknis, serta editor sampai tayang.',
    creative_bento_tags: [
      'Konsep & angle',
      'Koordinasi tim',
      'Jadwal publikasi',
      'Dokumentasi acara',
    ],
    caption_example_label: 'Contoh Caption Copywriting · Siap Tayang',
    caption_example_text:
      'Jangan sampai kamu cuma jadi penonton. Giliranmu yang tampil, berkarya, dan jadi bagian dari cerita berikutnya.',
    caption_example_hashtag: '#INTERMEDIA #AmikomPurwokerto',
    grading_bento_title: 'Color Grading & Video Editing',
    grading_bento_desc:
      'Mengubah footage mentah menjadi visual berkarakter dengan Adobe Premiere Pro & CapCut.',
    grading_bento_looks: [
      { tag: 'LOOK 01', name: 'SEGAR · OUTDOOR', bg: '#0fbf5f' },
      { tag: 'LOOK 02', name: 'SINEMATIK · EVENT', bg: '#0061ff' },
      { tag: 'LOOK 03', name: 'WARM CRAFT', bg: '#ff6a00' },
    ],
    three_d_bento_title: '3D Modeling & Animasi',
    three_d_bento_desc:
      'Pemodelan aset low-poly, lingkungan historis, dan animasi 3D menggunakan Blender — tervalidasi sertifikasi BNSP 3D Animation.',
    three_d_bento_bars: [42, 60, 50, 76, 64, 86, 100],
    design_bento_title: 'Desain Grafis & UI/UX',
    design_bento_desc:
      'Poster publikasi, carousel Instagram, ilustrasi komik minimalis, hingga prototipe di Figma UI/UX, Adobe Illustrator, dan Adobe Photoshop.',
    design_bento_tags: ['Figma UI/UX', 'Illustrator & PS'],
    web_bento_title: 'Pengembangan Web & Sistem TI',
    web_bento_desc:
      'Membangun halaman web interaktif, game browser HTML5, hingga proyek kolaborasi dengan GitHub, Docker, dan analisis sistem informasi.',
    web_bento_tags: ['HTML/CSS/JS', 'Game 3D', 'GitHub', 'Docker'],
    skill_cards_title: 'Keahlian, Tools & Bukti Karya',
    skill_cards: DEFAULT_SKILL_CARDS.map((card) => ({ ...card })),
    creative_bars_title: 'Keahlian Kreatif & Produksi Visual',
    creative_bars: [],
    tech_bars_title: 'Keahlian Teknis & Pengembangan IT',
    tech_bars: [],
  },

  about: {
    header: {
      num: '6',
      tag: 'Tentang Aku',
      heading_prefix: 'Mahasiswa TI yang jatuh cinta pada',
      heading_highlight: 'visual & cerita.',
      heading_suffix: '',
      description: '',
    },
    extra_paragraphs: [],
    photo_url: null,
    cv_button_label: 'Preview & Unduh CV Formal',
    copy_profile_label: 'Salin Profil Singkat',
    profile_field_labels: {
      nickname: 'Nama panggilan',
      nim: 'NIM',
      major: 'Program studi',
      class_semester: 'Kelas / semester',
      university: 'Kampus',
      location: 'Domisili',
    },
    leadership_summary_items: [
      { k: 'PERAN UTAMA', v: 'Koordinator Content Creator — UKM INTERMEDIA' },
      { k: 'PERIODE KEPENGURUSAN', v: '2025 / 2026 · {university}' },
      { k: 'KOORDINASI EVENT', v: 'Koordinator Volunteer — Pentas Banjoemas & Panitia IITC' },
    ],
    leadership_team_label: 'TIM YANG DIKOORDINASI',
    leadership_team_badges: [
      { t: 'CC', bg: '#c6f135' },
      { t: 'TK', bg: '#5eead4' },
      { t: 'ED', bg: '#ffb03a' },
    ],
    leadership_team_caption: 'kreatif · teknis · editor',
    setup_strip: SETUP_STRIP.map((st) => ({ ...st, items: [...st.items] })),
    principles: PRINCIPLES_LIST.map((pr) => ({ ...pr })),
  },

  faq: {
    header: {
      num: '7',
      tag: 'FAQ',
      heading_prefix: 'Sering ditanyakan',
      heading_highlight: '',
      heading_suffix: '',
      description:
        'Jawaban singkat seputar latar belakang, layanan kolaborasi, dan sistem portofolio ini.',
    },
    items: FAQ_ITEMS.map((item) => ({ ...item, enabled: true })),
  },

  contact_brief: {
    whatsapp_override: '',
    email_override: '',
    location_override: '',
    email_card_label: 'Email Langsung',
    email_send_label: 'Kirim Email',
    whatsapp_card_label: 'WhatsApp',
    whatsapp_chat_label: 'Chat Langsung',
    location_card_label: 'Domisili & Status',
    show_availability_badge: true,
    availability_badge: 'Terbuka proyek & kolaborasi',
    availability_dot_color: '#c6f135',
    copy_button_label: 'Salin',
    builder_title: 'Hubungi Aku',
    builder_subtitle:
      'Isi singkat aja buat nyusun pesan otomatis yang langsung siap dikirim ke WhatsApp atau disalin.',
    step_labels: ['Kebutuhan & Scope', 'Budget & Timeline', 'Detail & Kontak'],
    field_labels: {
      step_badge_prefix: 'Langkah',
      service_label: 'Layanan yang Dibutuhkan',
      service_hint: '(bisa pilih lebih dari satu)',
      service_other_placeholder: 'Sebutkan layanan lainnya...',
      service_error: 'Pilih minimal 1 layanan ya.',
      purpose_label: 'Keperluan',
      deliverable_label: 'Jenis Output / Deliverable',
      deliverable_hint: '(multi-select)',
      deliverable_other_placeholder: 'Sebutkan output lainnya...',
      volume_label: 'Perkiraan Jumlah / Durasi',
      volume_placeholder: 'Contoh: "5 slide carousel IG", "video 60 detik", "1 aset 3D"',
      budget_label: 'Range Budget (Rupiah)',
      budget_note_placeholder: 'Catatan / angka budget spesifik (opsional)',
      deadline_label: 'Target Waktu / Deadline',
      target_date_label: 'Tanggal Target Selesai (opsional)',
      coordination_label: 'Preferensi Koordinasi',
      sender_name_label: 'Nama kamu',
      sender_name_placeholder: 'Contoh: Raka Pratama',
      sender_name_error: 'Isi nama kamu dulu ya.',
      brand_label: 'Asal instansi / tim (opsional)',
      brand_placeholder: 'Contoh: Studio / Perusahaan / Komunitas',
      reply_contact_label: 'Kontak Balik (WA / Email / IG)',
      reply_contact_placeholder: 'Opsional',
      project_title_label: 'Judul Singkat Proyek',
      project_title_placeholder: 'Contoh: After Movie Seminar Nasional',
      project_title_error: 'Judul singkat proyek wajib diisi.',
      detail_label: 'Ceritain singkat aja',
      detail_placeholder:
        'Misal butuh desain/3D/web, perkiraan waktu, atau info posisi magang...',
      reference_label: 'Link Referensi (Opsional)',
      reference_placeholder: 'Google Drive, Pinterest, Instagram, YouTube, Figma, dll.',
      prev_button_label: 'Sebelumnya',
      next_button_label: 'Lanjut',
      ready_hint_label: 'Siap dikirim di panel kanan →',
      empty_options_text: 'Belum ada opsi yang ditampilkan.',
    },
    show_budget_section: true,
    service_items: [
      { id: 'svc-3d', label: '3D Modeling & Animasi', enabled: true },
      { id: 'svc-design', label: 'Desain Grafis & Branding', enabled: true },
      { id: 'svc-uiux', label: 'UI/UX Design (Figma)', enabled: true },
      { id: 'svc-video', label: 'Video Editing & Motion Graphics', enabled: true },
      { id: 'svc-web', label: 'Pengembangan Web / Portofolio', enabled: true },
      { id: 'svc-comic', label: 'Ilustrasi / Komik Strip', enabled: true },
      { id: 'svc-other', label: 'Lainnya', enabled: true },
    ],
    purpose_items: [
      { id: 'pur-personal', label: 'Personal', enabled: true },
      { id: 'pur-academic', label: 'Akademik / Tugas', enabled: true },
      { id: 'pur-event', label: 'Event / Organisasi', enabled: true },
      { id: 'pur-umkm', label: 'UMKM / Brand / Komersial', enabled: true },
    ],
    keperluan_items: KEPERLUAN_OPTIONS.map((label, idx) => ({
      id: `kep-${idx + 1}`,
      label,
      enabled: true,
    })),
    deliverable_items: [
      { id: 'del-render', label: 'Render Gambar / Turntable', enabled: true },
      { id: 'del-poster', label: 'Poster / Konten Feed & Carousel', enabled: true },
      { id: 'del-v169', label: 'Video 16:9 (Landscape)', enabled: true },
      { id: 'del-v916', label: 'Video 9:16 (Reels/TikTok/Shorts)', enabled: true },
      { id: 'del-figma', label: 'Prototype Figma', enabled: true },
      { id: 'del-web', label: 'Website Live', enabled: true },
      { id: 'del-source', label: 'File Sumber (.blend/.ai/.psd/.fig)', enabled: true },
      { id: 'del-other', label: 'Lainnya', enabled: true },
    ],
    budget_items: [
      { id: 'bgt-1', label: '< Rp 250.000', enabled: true },
      { id: 'bgt-2', label: 'Rp 250.000 – Rp 500.000', enabled: true },
      { id: 'bgt-3', label: 'Rp 500.000 – Rp 1.500.000', enabled: true },
      { id: 'bgt-4', label: 'Rp 1.500.000 – Rp 3.000.000', enabled: true },
      { id: 'bgt-5', label: '> Rp 3.000.000', enabled: true },
      { id: 'bgt-6', label: 'Belum pasti / Diskusi dulu', enabled: true },
    ],
    deadline_items: [
      { id: 'dl-1', label: 'Mendesak (< 3 hari)', enabled: true },
      { id: 'dl-2', label: 'Cepat (1 minggu)', enabled: true },
      { id: 'dl-3', label: 'Normal (2–3 minggu)', enabled: true },
      { id: 'dl-4', label: 'Fleksibel (1 bulan+)', enabled: true },
    ],
    coordination_items: [
      { id: 'crd-1', label: 'Chat WA saja', enabled: true },
      { id: 'crd-2', label: 'Butuh meeting online (Zoom/GMeet)', enabled: true },
      { id: 'crd-3', label: 'Konsep siap, langsung eksekusi', enabled: true },
    ],
    service_options: [
      '3D Modeling & Animasi',
      'Desain Grafis & Branding',
      'UI/UX Design (Figma)',
      'Video Editing & Motion Graphics',
      'Pengembangan Web / Portofolio',
      'Ilustrasi / Komik Strip',
      'Lainnya',
    ],
    purpose_options: [
      'Personal',
      'Akademik / Tugas',
      'Event / Organisasi',
      'UMKM / Brand / Komersial',
    ],
    keperluan_options: [...KEPERLUAN_OPTIONS],
    deliverable_options: [
      'Render Gambar / Turntable',
      'Poster / Konten Feed & Carousel',
      'Video 16:9 (Landscape)',
      'Video 9:16 (Reels/TikTok/Shorts)',
      'Prototype Figma',
      'Website Live',
      'File Sumber (.blend/.ai/.psd/.fig)',
      'Lainnya',
    ],
    budget_options: [
      '< Rp 250.000',
      'Rp 250.000 – Rp 500.000',
      'Rp 500.000 – Rp 1.500.000',
      'Rp 1.500.000 – Rp 3.000.000',
      '> Rp 3.000.000',
      'Belum pasti / Diskusi dulu',
    ],
    deadline_options: [
      'Mendesak (< 3 hari)',
      'Cepat (1 minggu)',
      'Normal (2–3 minggu)',
      'Fleksibel (1 bulan+)',
    ],
    coordination_options: [
      'Chat WA saja',
      'Butuh meeting online (Zoom/GMeet)',
      'Konsep siap, langsung eksekusi',
    ],
    wa_opening: DEFAULT_WA_OPENING,
    wa_body_template: DEFAULT_WA_BODY_TEMPLATE,
    wa_closing: DEFAULT_WA_CLOSING,
    preview_title: 'Pratinjau Pesan WhatsApp',
    preview_badge: 'Otomatis',
    send_wa_label: 'Kirim via WhatsApp',
    send_email_label: 'Kirim via Email',
    copy_brief_label: 'Salin Pesan',
    use_custom_social_links: false,
    social_links: [],
  },

  footer: {
    follow_global_brand: true,
    brand_name_override: '',
    tagline: '',
    logo_image_url: null,
    quick_links_follow_nav: true,
    quick_links: DEFAULT_NAV_LINKS.map((l) => ({ ...l })),
    social_links_follow_contact: true,
    social_links: [],
    show_admin_link: true,
    admin_link_label: 'Admin',
    copyright_template: '© {year} {full_name} — {major} · {university}.',
    note_text: '',
    show_back_to_top: false,
    back_to_top_label: 'Kembali ke atas',
    project_modal_cv_label: 'Lihat di CV Formal',
    project_modal_open_label: 'Buka Karya',
    project_modal_close_label: 'Tutup',
    cv_modal_title: 'CV Formal Otomatis (A4 Hitam-Putih ATS)',
    cv_modal_subtitle:
      'Header rata kiri · Sinkron langsung dengan data Supabase & tab CV Formal /admin',
  },
};

/* ==================== SAFE CLONE & MERGE HELPERS ==================== */

function cloneValue<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

export function getDefaultSiteContent<K extends SiteContentKey>(key: K): SiteContentMap[K] {
  return cloneValue(DEFAULT_SITE_CONTENT[key]);
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isImageUrlKey(key: string): boolean {
  return key.endsWith('_url') || key === 'beforeImage' || key === 'afterImage';
}

/**
 * Menggabungkan objek dari Supabase secara aman terhadap default:
 * - Properti primitif hanya menimpa jika tipe cocok.
 * - Properti array menimpa penuh jika berupa array valid.
 * - Properti null/URL dinormalisasi lewat safeUrl agar tidak ada URL berbahaya.
 */
function mergeWithDefault<T>(defaults: T, incoming: unknown): T {
  if (!isPlainObject(defaults) || !isPlainObject(incoming)) {
    return cloneValue(defaults);
  }
  const result = cloneValue(defaults) as Record<string, unknown>;
  for (const k of Object.keys(result)) {
    if (!(k in incoming)) continue;
    const defVal = result[k];
    const incVal = incoming[k];

    if (isImageUrlKey(k)) {
      if (incVal === null || incVal === '') {
        result[k] = null;
      } else if (typeof incVal === 'string') {
        const cleaned = safeUrl(incVal);
        result[k] = cleaned || null;
      }
      continue;
    }

    if (Array.isArray(defVal)) {
      if (Array.isArray(incVal)) {
        result[k] = cloneValue(incVal);
      }
      continue;
    }

    if (isPlainObject(defVal) && isPlainObject(incVal)) {
      result[k] = mergeWithDefault(defVal, incVal);
      continue;
    }

    if (typeof defVal === typeof incVal) {
      result[k] = incVal;
    }
  }
  return result as T;
}

function isSiteContentKey(raw: string): raw is SiteContentKey {
  return (SITE_CONTENT_KEYS as readonly string[]).includes(raw);
}

function sanitizeImageUrlsDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeImageUrlsDeep(item)) as unknown as T;
  }
  if (isPlainObject(value)) {
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (isImageUrlKey(k)) {
        if (v === null || v === '') next[k] = null;
        else if (typeof v === 'string') next[k] = safeUrl(v) || null;
        else next[k] = null;
      } else {
        next[k] = sanitizeImageUrlsDeep(v);
      }
    }
    return next as T;
  }
  return value;
}

/* ==================== SUPABASE CRUD HELPERS ==================== */

/**
 * Mengambil seluruh baris dari tabel `public.site_content` dan menggabungkannya
 * dengan nilai default. Aman bila tabel masih kosong, sebagian key belum ada,
 * atau koneksi / izin Supabase gagal (tidak pernah menyebabkan halaman blank).
 */
export async function fetchSiteContent(): Promise<FetchSiteContentResult> {
  const merged = cloneValue(DEFAULT_SITE_CONTENT);
  const loadedKeys: SiteContentKey[] = [];
  const errors: string[] = [];

  try {
    const { data, error } = await supabase
      .from('site_content')
      .select('key, value, updated_at');

    if (error) {
      errors.push(`site_content: ${error.message}`);
      return { data: merged, source: 'fallback', loadedKeys, errors };
    }

    if (Array.isArray(data)) {
      for (const row of data) {
        const keyStr = typeof row?.key === 'string' ? row.key.trim() : '';
        if (!isSiteContentKey(keyStr)) continue;
        const normalized = sanitizeImageUrlsDeep(
          mergeWithDefault(DEFAULT_SITE_CONTENT[keyStr], row.value)
        );
        (merged as Record<SiteContentKey, unknown>)[keyStr] = normalized;
        loadedKeys.push(keyStr);
      }
    }
  } catch (err) {
    errors.push(`site_content: ${err instanceof Error ? err.message : String(err)}`);
    return { data: merged, source: 'fallback', loadedKeys, errors };
  }

  const source: SiteContentSource =
    loadedKeys.length === 0
      ? 'fallback'
      : loadedKeys.length === SITE_CONTENT_KEYS.length
        ? 'supabase'
        : 'partial';

  return { data: merged, source, loadedKeys, errors };
}

/**
 * Upsert satu key CMS ke tabel `public.site_content`.
 */
export async function saveSiteContent<K extends SiteContentKey>(
  key: K,
  value: SiteContentMap[K]
): Promise<SiteContentMap[K]> {
  const cleanValue = sanitizeImageUrlsDeep(
    mergeWithDefault(DEFAULT_SITE_CONTENT[key], value)
  );
  const payload = {
    key,
    value: cleanValue,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('site_content')
    .upsert(payload, { onConflict: 'key' })
    .select('key, value')
    .single();

  if (error) {
    throw new Error(`Gagal menyimpan konten "${key}": ${error.message}`);
  }

  return sanitizeImageUrlsDeep(
    mergeWithDefault(DEFAULT_SITE_CONTENT[key], data?.value ?? cleanValue)
  );
}

/**
 * Menghapus override key tertentu di `public.site_content`
 * sehingga aplikasi kembali menggunakan nilai default lokal.
 */
export async function resetSiteContent<K extends SiteContentKey>(
  key: K
): Promise<SiteContentMap[K]> {
  const { error } = await supabase.from('site_content').delete().eq('key', key);
  if (error) {
    throw new Error(`Gagal mereset konten "${key}": ${error.message}`);
  }
  return getDefaultSiteContent(key);
}

/**
 * Upload gambar untuk CMS (`site_content`) ke bucket publik `portfolio-media`.
 * Validasi memakai `isValidImageFile` (JPG/PNG/WebP/GIF, maks 5 MB; SVG mentah ditolak).
 */
export async function uploadSiteContentImage(
  file: File,
  folder: 'site-content' | 'logos' | 'grading' | 'hero' = 'site-content'
): Promise<string> {
  const lowerName = file.name.toLowerCase();
  if (file.type === 'image/svg+xml' || lowerName.endsWith('.svg')) {
    throw new Error('File SVG mentah tidak diizinkan. Gunakan JPG, PNG, WebP, atau GIF.');
  }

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
    throw new Error(`Upload gambar gagal: ${uploadError.message}`);
  }

  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
