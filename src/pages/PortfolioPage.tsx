import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  Award,
  BookOpen,
  Box,
  Briefcase,
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  Layers,
  Menu,
  Palette,
  PenTool,
  Plus,
  Printer,
  Sparkles,
  Trophy,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FormalCvSheet } from '../components/cv/FormalCvSheet';
import { ContactBriefSection } from '../components/portfolio/ContactBriefSection';
import { HangingChips } from '../components/portfolio/HangingChips';
import { ColorGradingLab, TimelineStudio } from '../components/portfolio/InteractiveLabs';
import {
  AnimatedCounter,
  CursorAura,
  EASE_SMOOTH,
  MagneticWrap,
  ParallaxAccent,
  Reveal,
  SectionLabel,
  TiltSpotlightCard,
  VIEWPORT_ONCE,
  WordReveal,
  type RevealVariant,
} from '../components/portfolio/MotionPrimitives';
import { ProjectVisualCard } from '../components/portfolio/ProjectVisualCard';
import {
  formatFooterCopyright,
  sanitizeNavOrAnchorHref,
  sanitizeSocialHref,
} from '../lib/contactBriefHelpers';
import { downloadFormalCvDoc, triggerPrintFormalCv } from '../lib/cvExport';
import { renderPresetIcon } from '../lib/iconRegistry';
import {
  FAQ_ITEMS,
  PRINCIPLES_LIST,
  SERVICES_LIST,
  SETUP_STRIP,
  WORKFLOW_STEPS,
} from '../lib/portfolioContent';
import { navigateTo } from '../lib/router';
import { useSiteContent } from '../lib/SiteContentContext';
import { safeUrl } from '../lib/supabase';
import type { PortfolioBundle, ProjectRow } from '../lib/types';

interface ToastItem {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

const CREATIVE_BARS = [
  { label: 'Content Strategy, Copywriting & Feed IG', pct: 92, color: '#0061ff' },
  { label: 'Video Editing & Color Grading (Adobe Premiere Pro, CapCut)', pct: 90, color: '#ff6a00' },
  { label: 'Desain Grafis & UI/UX (Figma UI/UX, Adobe Illustrator, Adobe Photoshop)', pct: 88, color: '#6c5cff' },
  { label: '3D Modeling & Animasi (Blender · BNSP Certified)', pct: 86, color: '#0fbf5f' },
];

const TECH_BARS = [
  { label: 'Frontend Web Interaktif (HTML/CSS/JS)', pct: 88, color: '#0061ff' },
  { label: 'Prototyping, DFD/UML & Desain Sistem Informasi', pct: 85, color: '#6c5cff' },
  { label: 'Kolaborasi GitHub & Docker', pct: 82, color: '#0fbf5f' },
  { label: 'Leadership, Koordinasi Tim & Manajemen Event', pct: 91, color: '#ff6a00' },
];

const CYCLE_VARIANTS: RevealVariant[] = ['pop', 'tilt', 'flip', 'pop'];

function inferAchievementBadge(title: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('bnsp') || lower.includes('sertifikasi')) return 'Sertifikasi Nasional';
  if (lower.includes('juara') || lower.includes('lomba')) return 'Penghargaan Kompetisi';
  if (lower.includes('cisco') || lower.includes('credential')) return 'Kredensial Digital IT';
  return 'Pencapaian';
}

export function PortfolioPage({ bundle }: { bundle: PortfolioBundle }) {
  const heroRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const orbParallaxY1 = useTransform(heroScroll, [0, 1], [0, 110]);
  const orbParallaxY2 = useTransform(heroScroll, [0, 1], [0, -90]);
  const heroCardsY = useTransform(heroScroll, [0, 1], [0, -34]);
  const heroTitleY = useTransform(heroScroll, [0, 1], [0, -24]);

  const { content: siteContent } = useSiteContent();
  const navCfg = siteContent.global_nav;
  const heroCfg = siteContent.hero;
  const floatingCfg = siteContent.floating_logos;
  const sectionHeaders = siteContent.section_headers;
  const workflowCfg = siteContent.workflow;
  const aboutCfg = siteContent.about;
  const faqCfg = siteContent.faq;
  const contactCfg = siteContent.contact_brief;
  const footerCfg = siteContent.footer;

  const allFilterLabel = sectionHeaders.karya_filter_all_label?.trim() || 'Semua';

  const toolIconOverrideMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of sectionHeaders.keahlian_tool_icons || []) {
      const key = item.tool_name?.trim().toLowerCase();
      const url = safeUrl(item.icon_url);
      if (key && url) map.set(key, url);
    }
    return map;
  }, [sectionHeaders.keahlian_tool_icons]);

  const activeWorkflowSteps = useMemo(
    () => (workflowCfg.steps || []).filter((st) => st.enabled !== false),
    [workflowCfg.steps]
  );

  const activeFaqItems = useMemo(
    () => (faqCfg.items || []).filter((item) => item.enabled !== false),
    [faqCfg.items]
  );

  const activeNavLinks = useMemo(
    () => navCfg.nav_links.filter((l) => l.enabled !== false),
    [navCfg.nav_links]
  );

  const roleWords = useMemo(
    () => (heroCfg.role_words.length > 0 ? heroCfg.role_words : ['Kreator Digital']),
    [heroCfg.role_words]
  );

  const [roleIdx, setRoleIdx] = useState(0);
  const [navScrolled, setNavScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('__ALL__');
  const [selectedProject, setSelectedProject] = useState<ProjectRow | null>(null);
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  function notify(kind: 'success' | 'error' | 'info', text: string) {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRoleIdx((i) => (i + 1) % roleWords.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [roleWords.length]);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
        setCvModalOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const sortedProjects = useMemo(
    () => [...bundle.projects].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.projects]
  );

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of sortedProjects) {
      if (p.category.trim()) set.add(p.category.trim());
    }
    return ['__ALL__', ...Array.from(set)];
  }, [sortedProjects]);

  const filteredProjects = useMemo(() => {
    if (activeFilter === '__ALL__') return sortedProjects;
    return sortedProjects.filter((p) => p.category === activeFilter);
  }, [sortedProjects, activeFilter]);

  const publishedAchievements = useMemo(
    () => bundle.achievements.filter((a) => a.status === 'published'),
    [bundle.achievements]
  );

  const sortedExperiences = useMemo(
    () => [...bundle.experiences].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.experiences]
  );

  const sortedEducation = useMemo(
    () => [...bundle.education].sort((a, b) => a.sort_order - b.sort_order),
    [bundle.education]
  );

  const photoUrl = safeUrl(bundle.profile.photo_url);
  const nick = bundle.profile.nickname || 'Dai';
  const initial = (nick || bundle.profile.full_name || 'D').slice(0, 1).toUpperCase();
  const brandInitial = (navCfg.brand_initial?.trim() || initial).slice(0, 2);
  const brandName = navCfg.brand_name_override?.trim() || bundle.profile.full_name;
  const brandLogoUrl = safeUrl(navCfg.logo_image_url);
  const brandBgColor = navCfg.brand_bg_color?.trim() || '#101114';
  const brandDotColor = navCfg.brand_dot_color?.trim() || '#c6f135';
  const currentRoleWord = roleWords[roleIdx % roleWords.length] || roleWords[0];
  const heroLine1 =
    heroCfg.headline_line1_override?.trim() || `${heroCfg.greeting_prefix} ${nick}.`;
  const activeBokehDots = useMemo(
    () =>
      floatingCfg.enabled !== false
        ? floatingCfg.hero_bokeh_dots.filter((b) => b.enabled !== false)
        : [],
    [floatingCfg.enabled, floatingCfg.hero_bokeh_dots]
  );
  const activeStatementBadges = useMemo(
    () =>
      floatingCfg.enabled !== false
        ? floatingCfg.statement_badges.filter((s) => s.enabled !== false)
        : [],
    [floatingCfg.enabled, floatingCfg.statement_badges]
  );
  const activeToolMarquee = useMemo(
    () =>
      floatingCfg.tool_marquee_enabled !== false
        ? floatingCfg.tool_marquee_items.filter((t) => t.enabled !== false)
        : [],
    [floatingCfg.tool_marquee_enabled, floatingCfg.tool_marquee_items]
  );

  const footerBrandName =
    footerCfg.follow_global_brand !== false
      ? brandName
      : footerCfg.brand_name_override?.trim() || brandName;
  const footerLogoUrl =
    footerCfg.follow_global_brand !== false
      ? brandLogoUrl
      : safeUrl(footerCfg.logo_image_url) || brandLogoUrl;
  const footerQuickLinks = useMemo(() => {
    const source =
      footerCfg.quick_links_follow_nav !== false ? activeNavLinks : footerCfg.quick_links || [];
    return source
      .filter((l) => l.enabled !== false && l.label.trim().length > 0)
      .map((l) => ({
        label: l.label,
        href: sanitizeNavOrAnchorHref(l.href) || '#atas',
      }));
  }, [footerCfg.quick_links_follow_nav, activeNavLinks, footerCfg.quick_links]);

  const footerSocialLinks = useMemo(() => {
    if (footerCfg.social_links_follow_contact !== false) {
      if (contactCfg.use_custom_social_links) {
        return (contactCfg.social_links || [])
          .filter((s) => s.enabled !== false)
          .map((s) => ({
            id: s.id,
            platform: s.platform,
            handle: s.handle,
            href: sanitizeSocialHref(s.url),
            iconKey: s.icon_key,
            imageUrl: safeUrl(s.image_url),
          }))
          .filter((s) => Boolean(s.href && s.platform.trim()));
      }
      return (bundle.social_links || [])
        .map((s) => ({
          id: s.id,
          platform: s.platform,
          handle: '',
          href: sanitizeSocialHref(s.url),
          iconKey: '',
          imageUrl: '',
        }))
        .filter((s) => Boolean(s.href && s.platform.trim()));
    }
    return (footerCfg.social_links || [])
      .filter((s) => s.enabled !== false)
      .map((s) => ({
        id: s.id,
        platform: s.platform,
        handle: s.handle,
        href: sanitizeSocialHref(s.url),
        iconKey: s.icon_key,
        imageUrl: safeUrl(s.image_url),
      }))
      .filter((s) => Boolean(s.href && s.platform.trim()));
  }, [
    footerCfg.social_links_follow_contact,
    footerCfg.social_links,
    contactCfg.use_custom_social_links,
    contactCfg.social_links,
    bundle.social_links,
  ]);

  const footerCopyright = useMemo(
    () =>
      formatFooterCopyright(footerCfg.copyright_template, {
        full_name: bundle.profile.full_name,
        major: bundle.profile.major,
        university: bundle.profile.university,
      }),
    [footerCfg.copyright_template, bundle.profile.full_name, bundle.profile.major, bundle.profile.university]
  );

  async function handleCopyProfile() {
    const txt = `${bundle.profile.full_name} — ${bundle.profile.headline}\n${bundle.profile.major} (${bundle.profile.class_semester} · NIM ${bundle.profile.nim})\n${bundle.profile.university} · ${bundle.profile.location}\nEmail: ${bundle.profile.email}\nWA: ${bundle.profile.whatsapp}\n\n${bundle.profile.summary}`;
    try {
      await navigator.clipboard.writeText(txt);
      notify('success', 'Profil singkat berhasil disalin ke clipboard.');
    } catch {
      notify('error', 'Gagal menyalin profil. Silakan coba lagi.');
    }
  }

  return (
    <div id="atas" className="min-h-screen bg-[#fbfbfc] text-[#101114] relative overflow-x-clip">
      {/* 1. Scroll Progress Bar */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        className="no-print fixed top-0 inset-x-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#0061ff] via-[#6c5cff] to-[#c6f135]"
      />

      {/* 2. Floating Pill Navbar */}
      <motion.header
        initial={{ y: -60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="no-print fixed top-3 inset-x-0 z-40 px-4"
      >
        <div
          className={`mx-auto max-w-6xl flex items-center justify-between gap-3 rounded-full border px-3.5 sm:px-5 py-2.5 transition-all duration-300 ${
            navScrolled
              ? 'border-[#101114]/12 bg-white/90 shadow-[0_14px_38px_rgba(16,17,20,0.09)] backdrop-blur-xl'
              : 'border-[#101114]/8 bg-white/75 backdrop-blur-md'
          }`}
        >
          <a href="#atas" className="group flex items-center gap-2.5 shrink-0">
            <motion.span
              whileHover={{ rotate: -12, scale: 1.08 }}
              whileTap={{ scale: 0.92 }}
              style={{ background: brandBgColor }}
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white"
            >
              {brandLogoUrl ? (
                <img
                  src={brandLogoUrl}
                  alt={brandName}
                  className="h-full w-full object-contain p-1"
                />
              ) : (
                <>
                  {brandInitial}
                  <span style={{ color: brandDotColor }}>.</span>
                </>
              )}
            </motion.span>
            <span className="font-extrabold text-sm tracking-tight hidden sm:inline">
              {brandName}
            </span>
          </a>

          <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1">
            {activeNavLinks.map((l, idx) => (
              <motion.a
                key={`${l.href}-${idx}`}
                href={safeUrl(l.href) || (l.href.startsWith('#') ? l.href : '#atas')}
                whileHover={{ y: -1.5 }}
                whileTap={{ scale: 0.95 }}
                className="rounded-full px-3 py-1.5 text-xs font-bold text-[#101114]/70 hover:bg-[#f3f3f5] hover:text-[#101114] transition"
              >
                {l.label}
              </motion.a>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setCvModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-3.5 sm:px-4 py-2 text-xs font-bold text-white hover:bg-[#0061ff] transition cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{navCfg.cv_button_label || 'CV Formal'}</span>
            </motion.button>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-label={navCfg.mobile_menu_aria_label || 'Buka menu navigasi'}
              className="lg:hidden grid h-9 w-9 place-items-center rounded-full border border-[#101114]/12 bg-white text-[#101114] cursor-pointer"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {drawerOpen ? (
            <motion.div
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_SMOOTH }}
              className="lg:hidden mx-auto mt-2 max-w-6xl rounded-3xl border border-[#101114]/10 bg-white/95 p-3 shadow-xl backdrop-blur-xl"
            >
              <div className="grid grid-cols-2 gap-1.5">
                {activeNavLinks.map((l, idx) => (
                  <a
                    key={`m-${l.href}-${idx}`}
                    href={safeUrl(l.href) || (l.href.startsWith('#') ? l.href : '#atas')}
                    onClick={() => setDrawerOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#101114]/80 hover:bg-[#f3f3f5]"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.header>

      <main className="no-print">
        {/* ================= HERO ================= */}
        <section
          ref={heroRef}
          className="relative overflow-hidden pt-28 sm:pt-36 pb-16 sm:pb-24 min-h-[700px] flex items-center"
        >
          {/* Ambient Moving Parallax Gradient Orbs + Cursor Aura */}
          <CursorAura containerRef={heroRef} />
          <motion.div
            style={{ y: orbParallaxY1 }}
            aria-hidden="true"
            className="ambient-orb-1 pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-[#0061ff]/16 blur-3xl"
          />
          <motion.div
            style={{ y: orbParallaxY2 }}
            aria-hidden="true"
            className="ambient-orb-2 pointer-events-none absolute top-16 -right-24 h-[420px] w-[420px] rounded-full bg-[#c6f135]/24 blur-3xl"
          />
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.45, 0.72, 0.45] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/3 h-64 w-64 rounded-full bg-[#6c5cff]/14 blur-3xl"
          />

          {/* Subtle floating bokeh circles */}
          {activeBokehDots.length > 0 ? (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {activeBokehDots.map((b, i) => (
                <motion.span
                  key={b.id || i}
                  style={{ left: b.l, top: b.t, width: b.s, height: b.s, background: b.c }}
                  animate={{ y: [0, -18, 0], x: [0, i % 2 === 0 ? 10 : -10, 0], opacity: [0.22, 0.55, 0.22] }}
                  transition={{ duration: 4.5 + i, repeat: Infinity, delay: b.d, ease: 'easeInOut' }}
                  className="absolute rounded-full hidden sm:block"
                />
              ))}
            </div>
          ) : null}

          {/* Elastic Rubber-Band Hanging Editing & Photography Icons */}
          <HangingChips heroRef={heroRef} config={floatingCfg} />

          <div className="relative z-20 mx-auto max-w-5xl px-5 sm:px-6 text-center w-full">
            <motion.div style={{ y: heroTitleY }}>
              {/* Status Badge */}
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.88 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                whileHover={{ scale: 1.04 }}
                className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-[#101114]/10 bg-white/90 px-4 py-1.5 shadow-xs backdrop-blur-sm"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold">
                  {heroCfg.status_label}
                  <span className="status-dot-pulse inline-block h-2 w-2 rounded-full bg-[#0fbf5f]" />
                </span>
                <span className="text-xs font-medium text-[#101114]/65">
                  {heroCfg.status_text}
                </span>
              </motion.div>

              {/* Word-by-word Bouncy Blur-to-Sharp Headline */}
              <h1 className="mt-7 text-4xl sm:text-6xl lg:text-[66px] font-extrabold tracking-tight leading-[1.05] text-[#101114]">
                <WordReveal text={heroLine1} delayStart={0.08} stagger={0.06} />
                <br />
                <WordReveal text={heroCfg.headline_line2_prefix} delayStart={0.28} stagger={0.05} />{' '}
                <WordReveal
                  text={heroCfg.headline_highlight}
                  delayStart={0.5}
                  stagger={0.06}
                  className="text-[#0061ff] sm:whitespace-nowrap"
                />
              </h1>

              {/* Subtitle with Rotating Role */}
              <motion.p
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.52, ease: EASE_SMOOTH }}
                className="mx-auto mt-6 max-w-2xl text-sm sm:text-base lg:text-lg text-[#101114]/68 leading-relaxed"
              >
                <b className="text-[#101114]">{bundle.profile.full_name}</b> — {heroCfg.subtitle_connector}{' '}
                <span className="inline-flex min-w-[116px] sm:min-w-[134px] justify-center rounded-full bg-[#101114] px-3 py-0.5 text-xs sm:text-sm font-extrabold text-[#c6f135] align-baseline overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={currentRoleWord}
                      initial={{ opacity: 0, y: 12, rotate: -4 }}
                      animate={{ opacity: 1, y: 0, rotate: 0 }}
                      exit={{ opacity: 0, y: -12, rotate: 4 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                    >
                      {currentRoleWord}
                    </motion.span>
                  </AnimatePresence>
                </span>
                , {heroCfg.subtitle_university_prefix} {bundle.profile.university}, {heroCfg.subtitle_suffix}
              </motion.p>

              {/* Magnetic CTA Buttons */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.65, ease: EASE_SMOOTH }}
                className="mt-8 flex flex-wrap items-center justify-center gap-3"
              >
                <MagneticWrap>
                  <motion.a
                    href={safeUrl(heroCfg.cta_primary_href) || (heroCfg.cta_primary_href.startsWith('#') ? heroCfg.cta_primary_href : '#karya')}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#23252c] transition"
                  >
                    {heroCfg.cta_primary_label}
                  </motion.a>
                </MagneticWrap>
                <MagneticWrap>
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setCvModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0061ff] px-6 py-3 text-sm font-bold text-white shadow-[0_10px_28px_rgba(0,97,255,0.28)] hover:brightness-110 transition cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    {heroCfg.cta_cv_label}
                  </motion.button>
                </MagneticWrap>
                <MagneticWrap>
                  <motion.a
                    href={safeUrl(heroCfg.cta_secondary_href) || (heroCfg.cta_secondary_href.startsWith('#') ? heroCfg.cta_secondary_href : '#kontak')}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    className="group inline-flex items-center gap-2 rounded-full border border-[#101114]/15 bg-white px-6 py-3 text-sm font-bold text-[#101114] hover:bg-[#f3f3f5] transition"
                  >
                    {heroCfg.cta_secondary_label}
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </motion.a>
                </MagneticWrap>
              </motion.div>

              {/* Meta Row */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.78 }}
                className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-semibold text-[#101114]/52"
              >
                <span>{bundle.profile.class_semester}</span>
                <span className="h-1 w-1 rounded-full bg-[#101114]/25" />
                <span>{bundle.profile.university}</span>
                {heroCfg.meta_certification_label ? (
                  <>
                    <span className="h-1 w-1 rounded-full bg-[#101114]/25" />
                    <span>{heroCfg.meta_certification_label}</span>
                  </>
                ) : null}
                <span className="h-1 w-1 rounded-full bg-[#101114]/25" />
                <span>{bundle.profile.location}</span>
              </motion.div>
            </motion.div>

            {/* Hero Pillar Cards: 3D Tilt + Spotlight + Continuous gentle bob */}
            <motion.div
              style={{ y: heroCardsY }}
              className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-left"
            >
              {heroCfg.pillar_cards.map((card, i) => (
                <TiltSpotlightCard
                  key={card.id || card.title}
                  delay={0.68 + i * 0.08}
                  variant={CYCLE_VARIANTS[i % CYCLE_VARIANTS.length]}
                  spotlightColor={card.spot}
                  className="group rounded-3xl border border-[#101114]/8 bg-white p-5 shadow-[0_10px_28px_rgba(16,17,20,0.04)] hover:border-[#101114]/20"
                >
                  <motion.div
                    animate={{ y: [0, -5, 0], rotate: [0, i % 2 === 0 ? 4 : -4, 0] }}
                    transition={{
                      duration: 3.6 + i * 0.4,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="mb-4 grid h-12 w-12 place-items-center rounded-2xl"
                    style={{ background: card.tint, color: card.accent }}
                  >
                    {renderPresetIcon(card.icon_key, 'h-5 w-5')}
                  </motion.div>
                  <h3 className="text-sm font-extrabold tracking-tight">{card.title}</h3>
                  <p className="mt-1 text-xs font-medium text-[#101114]/55">{card.sub}</p>
                </TiltSpotlightCard>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ================= STATEMENT & METRICS ================= */}
        <section className="relative mx-auto max-w-6xl px-5 sm:px-6 pt-8 pb-16">
          <ParallaxAccent
            rangeY={[-26, 26]}
            rangeRotate={[-18, 22]}
            className="hidden lg:block absolute -right-4 top-6 h-16 w-16 rounded-2xl border-2 border-[#0061ff]/20"
          >
            <div className="h-full w-full" />
          </ParallaxAccent>

          <Reveal className="max-w-4xl" blur variant="pop">
            <p className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1.28]">
              {nick}
              {activeStatementBadges[0] ? (
                <>
                  {' '}
                  <motion.span
                    animate={{ rotate: [-6, 6, -6], y: [0, -4, 0] }}
                    transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ background: activeStatementBadges[0].bg, color: activeStatementBadges[0].color }}
                    className="inline-flex align-middle h-9 w-9 items-center justify-center overflow-hidden rounded-xl mx-0.5 shadow-sm"
                  >
                    {safeUrl(activeStatementBadges[0].image_url) ? (
                      <img src={safeUrl(activeStatementBadges[0].image_url)} alt={activeStatementBadges[0].label} className="h-5 w-5 object-contain" />
                    ) : (
                      renderPresetIcon(activeStatementBadges[0].icon_key, 'h-4 w-4')
                    )}
                  </motion.span>
                </>
              ) : null}{' '}
              {heroCfg.statement_prefix}
              {activeStatementBadges[1] ? (
                <>
                  {' '}
                  <motion.span
                    animate={{ rotate: [6, -6, 6], y: [0, -4, 0] }}
                    transition={{ duration: 3.6, repeat: Infinity, delay: 0.4, ease: 'easeInOut' }}
                    style={{ background: activeStatementBadges[1].bg, color: activeStatementBadges[1].color }}
                    className="inline-flex align-middle h-9 w-9 items-center justify-center overflow-hidden rounded-xl mx-0.5 shadow-sm"
                  >
                    {safeUrl(activeStatementBadges[1].image_url) ? (
                      <img src={safeUrl(activeStatementBadges[1].image_url)} alt={activeStatementBadges[1].label} className="h-5 w-5 object-contain" />
                    ) : (
                      renderPresetIcon(activeStatementBadges[1].icon_key, 'h-4 w-4')
                    )}
                  </motion.span>
                </>
              ) : null}{' '}
              {heroCfg.statement_middle_1}
              {activeStatementBadges[2] ? (
                <>
                  {' '}
                  <motion.span
                    animate={{ rotate: [-8, 8, -8], scale: [1, 1.08, 1] }}
                    transition={{ duration: 3.4, repeat: Infinity, delay: 0.8, ease: 'easeInOut' }}
                    style={{ background: activeStatementBadges[2].bg, color: activeStatementBadges[2].color }}
                    className="inline-flex align-middle h-9 w-9 items-center justify-center overflow-hidden rounded-xl mx-0.5 shadow-sm"
                  >
                    {safeUrl(activeStatementBadges[2].image_url) ? (
                      <img src={safeUrl(activeStatementBadges[2].image_url)} alt={activeStatementBadges[2].label} className="h-5 w-5 object-contain" />
                    ) : (
                      renderPresetIcon(activeStatementBadges[2].icon_key, 'h-4 w-4')
                    )}
                  </motion.span>
                </>
              ) : null}{' '}
              {heroCfg.statement_middle_2}
              {activeStatementBadges[3] ? (
                <>
                  {' '}
                  <motion.span
                    animate={{ rotate: [5, -5, 5], y: [0, -4, 0] }}
                    transition={{ duration: 3.8, repeat: Infinity, delay: 1.1, ease: 'easeInOut' }}
                    style={{ background: activeStatementBadges[3].bg, color: activeStatementBadges[3].color }}
                    className="inline-flex align-middle h-9 w-9 items-center justify-center overflow-hidden rounded-xl mx-0.5 shadow-sm"
                  >
                    {safeUrl(activeStatementBadges[3].image_url) ? (
                      <img src={safeUrl(activeStatementBadges[3].image_url)} alt={activeStatementBadges[3].label} className="h-5 w-5 object-contain" />
                    ) : (
                      renderPresetIcon(activeStatementBadges[3].icon_key, 'h-4 w-4')
                    )}
                  </motion.span>
                </>
              ) : null}{' '}
              {heroCfg.statement_middle_3}
            </p>
          </Reveal>
          <Reveal delay={0.1} variant="up" className="mt-5 max-w-3xl">
            <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
              {heroCfg.statement_desc}
            </p>
          </Reveal>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {heroCfg.metrics.map((m, idx) => {
              const targetVal =
                m.value_source === 'projects_count'
                  ? sortedProjects.length
                  : m.value_source === 'achievements_count'
                    ? publishedAchievements.length
                    : m.static_value;
              return (
                <TiltSpotlightCard
                  key={m.id || m.title}
                  delay={idx * 0.08}
                  variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                  spotlightColor={m.spot}
                  className="rounded-3xl border border-[#101114]/8 bg-white p-6 shadow-xs"
                >
                  <div className="text-4xl font-black tracking-tight text-[#101114]">
                    <AnimatedCounter target={targetVal} suffix={m.suffix} />
                  </div>
                  <b className="mt-2 block text-sm font-extrabold">{m.title}</b>
                  <p className="mt-1 text-xs text-[#101114]/55 leading-relaxed">{m.desc}</p>
                </TiltSpotlightCard>
              );
            })}
          </div>
        </section>

        {/* Kinetic Ticker Band 1 */}
        {heroCfg.kinetic_ticker_1.length > 0 ? (
          <div className="overflow-hidden border-y border-[#101114]/8 bg-[#101114] py-4 text-white">
            <div className="flex w-max animate-marquee items-center gap-8 text-sm font-extrabold uppercase tracking-wider">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8">
                  {heroCfg.kinetic_ticker_1.map((label, idx) => (
                    <span key={`${dup}-${idx}-${label}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                      {label}
                      <i className="h-2 w-2 rounded-full bg-[#c6f135]" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* ================= 1 KARYA ================= */}
        <section id="karya" className="relative mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <ParallaxAccent
            rangeY={[-36, 36]}
            rangeRotate={[-24, 24]}
            className="hidden lg:block absolute -left-8 top-32 h-14 w-14 rounded-full bg-[#c6f135]/40 blur-[1px]"
          >
            <div className="h-full w-full" />
          </ParallaxAccent>

          <SectionLabel num={sectionHeaders.karya.num || '1'} tag={sectionHeaders.karya.tag || 'Karya Pilihan'} />
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <Reveal className="lg:col-span-7" blur variant="left">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                {sectionHeaders.karya.heading_prefix}{' '}
                {sectionHeaders.karya.heading_highlight ? (
                  <span className="text-[#0061ff]">{sectionHeaders.karya.heading_highlight}</span>
                ) : null}
                {sectionHeaders.karya.heading_suffix ? ` ${sectionHeaders.karya.heading_suffix}` : ''}
              </h2>
            </Reveal>
            <Reveal className="lg:col-span-5" delay={0.08} variant="right">
              <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                {sectionHeaders.karya.description}
              </p>
            </Reveal>
          </div>

          {/* Filter Pills with layoutId */}
          <Reveal className="mt-8 flex flex-wrap gap-2" delay={0.1} variant="pop">
            {categories.map((cat) => {
              const isAll = cat === '__ALL__';
              const displayCat = isAll ? allFilterLabel : cat;
              const count = isAll
                ? sortedProjects.length
                : sortedProjects.filter((p) => p.category === cat).length;
              const active = activeFilter === cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setActiveFilter(cat)}
                  className={`relative inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                    active
                      ? 'border-[#101114] text-white'
                      : 'border-[#101114]/12 bg-white text-[#101114]/75 hover:border-[#101114]/35'
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="workFilterPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#101114]"
                    />
                  ) : null}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    {displayCat}
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#f3f3f5] text-[#101114]/65'
                      }`}
                    >
                      {count}
                    </span>
                  </span>
                </motion.button>
              );
            })}
          </Reveal>

          {/* Works Grid with 3D Tilt + Spotlight */}
          {filteredProjects.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-[#101114]/15 bg-white p-10 text-center text-sm font-semibold text-[#101114]/55">
              {sectionHeaders.karya_empty_text || 'Belum ada karya pada kategori ini.'}
            </div>
          ) : (
            <motion.div layout className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              <AnimatePresence mode="popLayout">
                {filteredProjects.map((project, idx) => (
                  <TiltSpotlightCard
                    key={project.id}
                    delay={Math.min(idx * 0.05, 0.25)}
                    variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                    maxTilt={6}
                    spotlightColor="rgba(0, 97, 255, 0.13)"
                    onClick={() => setSelectedProject(project)}
                    className="group cursor-pointer rounded-3xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:border-[#0061ff]/40 transition-colors"
                  >
                    <div className="flex h-full flex-col">
                      <ProjectVisualCard project={project} />
                      <div className="mt-4 flex items-center justify-between gap-2 text-[11px] font-bold">
                        <span className="rounded-full bg-[#f3f3f5] px-2.5 py-1 text-[#101114]/75 truncate">
                          {project.category}
                        </span>
                        <span className="text-[#101114]/45 shrink-0">{project.year}</span>
                      </div>
                      <h3 className="mt-2.5 text-base font-extrabold tracking-tight group-hover:text-[#0061ff] transition-colors">
                        {project.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-[#101114]/60 leading-relaxed line-clamp-2 flex-1">
                        {project.summary}
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-[#101114]/8 pt-3 text-xs font-bold text-[#101114]/75">
                        <span className="truncate">{project.role}</span>
                        <span className="inline-flex items-center gap-1 text-[#0061ff] shrink-0">
                          {sectionHeaders.karya_detail_label || 'Detail'}
                          <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                        </span>
                      </div>
                    </div>
                  </TiltSpotlightCard>
                ))}
              </AnimatePresence>
            </motion.div>
          )}
        </section>

        {/* ================= 1B LAB COLOR GRADING ================= */}
        <ColorGradingLab />

        {/* ================= 2 KEAHLIAN ================= */}
        <section id="keahlian" className="relative mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <ParallaxAccent
            rangeY={[28, -28]}
            rangeRotate={[0, 90]}
            className="hidden lg:block absolute right-0 top-24 h-12 w-12 rounded-xl border-2 border-[#6c5cff]/25"
          >
            <div className="h-full w-full" />
          </ParallaxAccent>

          <SectionLabel num={sectionHeaders.keahlian.num || '2'} tag={sectionHeaders.keahlian.tag || 'Keahlian & Tools'} />
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <Reveal className="lg:col-span-7" blur variant="left">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                {sectionHeaders.keahlian.heading_prefix}{' '}
                {sectionHeaders.keahlian.heading_highlight ? (
                  <span className="text-[#0061ff]">{sectionHeaders.keahlian.heading_highlight}</span>
                ) : null}
                {sectionHeaders.keahlian.heading_suffix ? ` ${sectionHeaders.keahlian.heading_suffix}` : ''}
              </h2>
            </Reveal>
            <Reveal className="lg:col-span-5" delay={0.08} variant="right">
              <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                {sectionHeaders.keahlian.description}
              </p>
            </Reveal>
          </div>

          {/* Bento Grid with 3D Tilt */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <TiltSpotlightCard
              variant="left"
              spotlightColor="rgba(0,97,255,0.12)"
              className="lg:col-span-2 rounded-3xl border border-[#101114]/10 bg-white p-6 sm:p-7 shadow-xs"
            >
              <h3 className="text-lg font-extrabold">{workflowCfg.creative_bento_title}</h3>
              <p className="mt-2 text-sm text-[#101114]/65 leading-relaxed">
                {workflowCfg.creative_bento_desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {workflowCfg.creative_bento_tags.map((tag, i) => (
                  <motion.span
                    key={`${tag}-${i}`}
                    initial={{ opacity: 0, scale: 0.75 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ type: 'spring', stiffness: 320, damping: 18, delay: 0.1 + i * 0.06 }}
                    whileHover={{ y: -3, scale: 1.05 }}
                    className="rounded-full bg-[#f3f3f5] px-3 py-1.5 text-xs font-bold text-[#101114]/80"
                  >
                    {tag}
                  </motion.span>
                ))}
              </div>
              <div className="mt-5 rounded-2xl border border-[#101114]/8 bg-[#fbfbfc] p-4">
                <div className="flex items-center gap-2.5 text-xs">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#101114] text-white font-extrabold">
                    {initial}
                  </span>
                  <span className="font-bold">{workflowCfg.caption_example_label}</span>
                </div>
                <p className="mt-2 text-xs text-[#101114]/70 leading-relaxed">
                  {workflowCfg.caption_example_text}{' '}
                  <b className="text-[#0061ff]">{workflowCfg.caption_example_hashtag}</b>
                </p>
              </div>
            </TiltSpotlightCard>

            <TiltSpotlightCard
              delay={0.08}
              variant="flip"
              spotlightColor="rgba(198,241,53,0.16)"
              className="rounded-3xl border border-[#101114]/10 bg-[#101114] p-6 sm:p-7 text-white shadow-sm"
            >
              <h3 className="text-lg font-extrabold">{workflowCfg.grading_bento_title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-white/70 leading-relaxed">
                {workflowCfg.grading_bento_desc}
              </p>
              <div className="mt-6 space-y-2.5">
                {workflowCfg.grading_bento_looks.map((look, i) => (
                  <motion.div
                    key={`${look.tag}-${i}`}
                    whileHover={{ x: 8, scale: 1.03 }}
                    animate={{ x: [0, i % 2 === 0 ? 4 : -4, 0] }}
                    transition={{
                      x: { duration: 4 + i * 0.5, repeat: Infinity, ease: 'easeInOut' },
                    }}
                    className="rounded-2xl px-4 py-3 text-xs font-extrabold flex items-center justify-between"
                    style={{ background: look.bg }}
                  >
                    <span>{look.name}</span>
                    <span className="opacity-75 text-[10px]">{look.tag}</span>
                  </motion.div>
                ))}
              </div>
            </TiltSpotlightCard>

            <TiltSpotlightCard
              delay={0.1}
              variant="pop"
              spotlightColor="rgba(108,92,255,0.14)"
              className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
            >
              <h3 className="text-base font-extrabold">{workflowCfg.three_d_bento_title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#101114]/65 leading-relaxed">
                {workflowCfg.three_d_bento_desc}
              </p>
              <div className="mt-5 flex h-16 items-end gap-2">
                {workflowCfg.three_d_bento_bars.map((h, i, arr) => (
                  <motion.span
                    key={i}
                    initial={{ height: '12%' }}
                    whileInView={{ height: `${h}%` }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 0.65, delay: i * 0.06, ease: EASE_SMOOTH }}
                    whileHover={{ scaleY: 1.15 }}
                    className="flex-1 rounded-t-md origin-bottom"
                    style={{ background: i === arr.length - 1 ? '#6c5cff' : '#e6e8ee' }}
                  />
                ))}
              </div>
            </TiltSpotlightCard>

            <TiltSpotlightCard
              delay={0.14}
              variant="tilt"
              spotlightColor="rgba(255,106,0,0.13)"
              className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
            >
              <h3 className="text-base font-extrabold">{workflowCfg.design_bento_title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#101114]/65 leading-relaxed">
                {workflowCfg.design_bento_desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {workflowCfg.design_bento_tags.map((tag, i) => (
                  <motion.span
                    key={`${tag}-${i}`}
                    whileHover={{ scale: 1.08 }}
                    className={`rounded-full px-3 py-1 text-xs font-bold ${
                      i % 2 === 0
                        ? 'bg-[#6c5cff]/10 text-[#6c5cff]'
                        : 'bg-[#ff6a00]/10 text-[#ff6a00]'
                    }`}
                  >
                    {tag}
                  </motion.span>
                ))}
              </div>
            </TiltSpotlightCard>

            <TiltSpotlightCard
              delay={0.18}
              variant="flip"
              spotlightColor="rgba(15,191,95,0.13)"
              className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
            >
              <h3 className="text-base font-extrabold">{workflowCfg.web_bento_title}</h3>
              <p className="mt-2 text-xs sm:text-sm text-[#101114]/65 leading-relaxed">
                {workflowCfg.web_bento_desc}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {workflowCfg.web_bento_tags.map((t, i) => (
                  <motion.span key={`${t}-${i}`} whileHover={{ y: -2, scale: 1.06 }} className="rounded-full bg-[#f3f3f5] px-2.5 py-1 text-[11px] font-bold text-[#101114]/80">
                    {t}
                  </motion.span>
                ))}
              </div>
            </TiltSpotlightCard>
          </div>

          {/* Animated Skill Progress Bars */}
          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
            {[
              {
                title: sectionHeaders.keahlian_creative_bars_title || workflowCfg.creative_bars_title,
                icon: <Palette className="h-4 w-4" />,
                iconBg: '#0061ff',
                bars: workflowCfg.creative_bars,
                variant: 'left' as RevealVariant,
              },
              {
                title: sectionHeaders.keahlian_tech_bars_title || workflowCfg.tech_bars_title,
                icon: <Code2 className="h-4 w-4" />,
                iconBg: '#101114',
                bars: workflowCfg.tech_bars,
                variant: 'right' as RevealVariant,
              },
            ].map((panel, pIdx) => (
              <Reveal
                key={`${panel.title}-${pIdx}`}
                delay={pIdx * 0.08}
                variant={panel.variant}
                className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
              >
                <h4 className="flex items-center gap-2.5 text-sm font-extrabold">
                  <motion.span
                    whileHover={{ rotate: 180 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                    className="grid h-8 w-8 place-items-center rounded-xl text-white"
                    style={{ background: panel.iconBg }}
                  >
                    {panel.icon}
                  </motion.span>
                  {panel.title}
                </h4>
                <div className="mt-5 space-y-4">
                  {panel.bars.map((bar, bIdx) => (
                    <div key={`${bar.label}-${bIdx}`}>
                      <div className="flex items-center justify-between text-xs font-bold gap-2 mb-1.5">
                        <span className="text-[#101114]/85">{bar.label}</span>
                        <span className="text-[#101114]/55 shrink-0">{bar.pct}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#f3f3f5]">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${bar.pct}%` }}
                          viewport={VIEWPORT_ONCE}
                          transition={{ duration: 0.9, delay: 0.08 + bIdx * 0.08, ease: EASE_SMOOTH }}
                          className="h-full rounded-full"
                          style={{ background: bar.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>

          {/* Tool Marquee */}
          {activeToolMarquee.length > 0 ? (
            <div className="mt-8 overflow-hidden rounded-full border border-[#101114]/8 bg-white py-3.5 shadow-xs">
              <div className="flex w-max animate-marquee items-center gap-3">
                {[0, 1].map((dup) => (
                  <div key={dup} className="flex items-center gap-3 pr-3">
                    {activeToolMarquee.map((item, idx) => {
                      const overrideUrl = toolIconOverrideMap.get(item.name.trim().toLowerCase());
                      const imgUrl = overrideUrl || safeUrl(item.image_url);
                      return (
                        <span
                          key={`${dup}-${idx}-${item.name}`}
                          className="inline-flex items-center gap-2 rounded-full border border-[#101114]/8 bg-[#fbfbfc] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap hover:scale-105 transition-transform"
                        >
                          {imgUrl ? (
                            <img src={imgUrl} alt={item.name} className="h-4 w-4 object-contain" />
                          ) : item.icon_key ? (
                            <span style={{ color: item.color }}>
                              {renderPresetIcon(item.icon_key, 'h-3.5 w-3.5')}
                            </span>
                          ) : (
                            <i className="h-2.5 w-2.5 rounded-full" style={{ background: item.color }} />
                          )}
                          {item.name}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* Interactive Timeline Studio */}
          <TimelineStudio />
        </section>

        {/* ================= 3 ALUR KERJA ================= */}
        <section id="alur" className="mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <div className="text-center max-w-2xl mx-auto">
            <SectionLabel num={workflowCfg.header.num || '3'} tag={workflowCfg.header.tag || 'Alur Kerja'} center />
            <Reveal blur variant="pop">
              <h2 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                {workflowCfg.header.heading_prefix}{' '}
                {workflowCfg.header.heading_highlight ? (
                  <span className="text-[#0061ff]">{workflowCfg.header.heading_highlight}</span>
                ) : null}
                {workflowCfg.header.heading_suffix ? ` ${workflowCfg.header.heading_suffix}` : ''}
              </h2>
            </Reveal>
            {workflowCfg.header.description ? (
              <Reveal delay={0.08}>
                <p className="mt-3 text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                  {workflowCfg.header.description}
                </p>
              </Reveal>
            ) : null}
          </div>

          {activeWorkflowSteps.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {activeWorkflowSteps.map((st, idx) => {
                const iconImg = safeUrl(st.image_url);
                return (
                  <TiltSpotlightCard
                    key={`${st.num}-${idx}`}
                    delay={idx * 0.08}
                    variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                    spotlightColor="rgba(0,97,255,0.12)"
                    className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs flex flex-col justify-between"
                  >
                    <div className="flex h-full flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black tracking-widest text-[#101114]/45">
                            {st.num}
                          </span>
                          {iconImg ? (
                            <span
                              className="grid h-7 w-7 place-items-center rounded-lg overflow-hidden"
                              style={{ background: `${st.color}18` }}
                            >
                              <img src={iconImg} alt="" className="h-4 w-4 object-contain" />
                            </span>
                          ) : st.icon_key ? (
                            <span
                              className="grid h-7 w-7 place-items-center rounded-lg text-white"
                              style={{ background: st.color }}
                            >
                              {renderPresetIcon(st.icon_key, 'h-3.5 w-3.5')}
                            </span>
                          ) : (
                            <motion.span
                              animate={{ scale: [1, 1.35, 1] }}
                              transition={{ duration: 2.6, repeat: Infinity, delay: idx * 0.4 }}
                              className="h-3 w-3 rounded-full"
                              style={{ background: st.color }}
                            />
                          )}
                        </div>
                        <h3 className="mt-4 text-lg font-extrabold tracking-tight">{st.title}</h3>
                        <p className="mt-2 text-xs sm:text-sm text-[#101114]/65 leading-relaxed">
                          {st.desc}
                        </p>
                      </div>
                      {st.output ? (
                        <div className="mt-5 rounded-xl bg-[#f3f3f5] px-3 py-2 text-[11px] font-bold text-[#101114]/80">
                          Output: {st.output}
                        </div>
                      ) : null}
                    </div>
                  </TiltSpotlightCard>
                );
              })}
            </div>
          ) : null}

          {workflowCfg.note_text?.trim() || workflowCfg.cta_label?.trim() ? (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-center text-sm text-[#101114]/70">
              {workflowCfg.note_text?.trim() ? <span>{workflowCfg.note_text}</span> : null}
              {workflowCfg.cta_label?.trim() ? (
                <a
                  href={
                    safeUrl(workflowCfg.cta_href) ||
                    (workflowCfg.cta_href?.startsWith('#') ? workflowCfg.cta_href : '#kontak')
                  }
                  className="font-extrabold text-[#0061ff] hover:underline"
                >
                  {workflowCfg.cta_label}
                </a>
              ) : null}
            </div>
          ) : null}
        </section>

        {/* Reverse Lime Kinetic Band */}
        {floatingCfg.kinetic_ticker_2.length > 0 ? (
          <div className="mt-20 overflow-hidden bg-[#c6f135] py-3.5 text-[#142006]">
            <div className="flex w-max animate-marquee-reverse items-center gap-8 text-sm font-black uppercase tracking-wider">
              {[0, 1].map((dup) => (
                <div key={dup} className="flex items-center gap-8 pr-8">
                  {floatingCfg.kinetic_ticker_2.map((label, idx) => (
                    <span key={`${dup}-${idx}-${label}`} className="inline-flex items-center gap-8 whitespace-nowrap">
                      {label}
                      <i className="h-2 w-2 rounded-full bg-[#101114]" />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* ================= 3B LAYANAN ================= */}
        <section id="layanan" className="mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <SectionLabel num={sectionHeaders.layanan.num || '3B'} tag={sectionHeaders.layanan.tag || 'Layanan'} />
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <Reveal className="lg:col-span-7" blur variant="left">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                {sectionHeaders.layanan.heading_prefix}{' '}
                {sectionHeaders.layanan.heading_highlight ? (
                  <span className="text-[#0061ff]">{sectionHeaders.layanan.heading_highlight}</span>
                ) : null}
                {sectionHeaders.layanan.heading_suffix ? ` ${sectionHeaders.layanan.heading_suffix}` : ''}
              </h2>
            </Reveal>
            <Reveal className="lg:col-span-5" delay={0.08} variant="right">
              <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                {sectionHeaders.layanan.description}
              </p>
            </Reveal>
          </div>

          {workflowCfg.services.length > 0 ? (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {workflowCfg.services.map((sv, idx) => (
                <TiltSpotlightCard
                  key={sv.id || `sv-${idx}`}
                  delay={idx * 0.08}
                  variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                  spotlightColor="rgba(0,97,255,0.12)"
                  className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="h-3 w-3 rounded-full" style={{ background: sv.color }} />
                        <span className="rounded-full bg-[#f3f3f5] px-2.5 py-0.5 text-[10px] font-extrabold">
                          {sv.label}
                        </span>
                      </div>
                      <h3 className="mt-4 text-base font-extrabold leading-snug">{sv.title}</h3>
                      <p className="mt-2 text-xs text-[#101114]/65 leading-relaxed">{sv.desc}</p>
                      <ul className="mt-4 space-y-1.5">
                        {sv.points.map((pt, ptIdx) => (
                          <li key={`${pt}-${ptIdx}`} className="flex items-start gap-2 text-xs font-medium text-[#101114]/75">
                            <Check className="h-3.5 w-3.5 text-[#0fbf5f] shrink-0 mt-0.5" />
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5 flex items-center justify-between border-t border-[#101114]/8 pt-3">
                      <span className="text-[11px] font-extrabold text-[#101114]/65">
                        {sectionHeaders.layanan_eta_prefix || 'Est.'} {sv.eta}
                      </span>
                      <a href="#kontak" className="text-xs font-extrabold text-[#0061ff] hover:underline">
                        {workflowCfg.services_cta_label || 'Buat Brief →'}
                      </a>
                    </div>
                  </div>
                </TiltSpotlightCard>
              ))}
            </div>
          ) : null}
        </section>

        {/* ================= 4 PENGALAMAN & PENDIDIKAN ================= */}
        <section id="pengalaman" className="mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Dark Leadership Summary */}
            <Reveal variant="left" className="lg:col-span-5 rounded-3xl bg-[#101114] p-7 text-white shadow-xl space-y-4">
              <motion.div
                animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.06, 1] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
                className="grid h-11 w-11 place-items-center rounded-2xl bg-[#c6f135] text-[#142006]"
              >
                <Sparkles className="h-5 w-5" />
              </motion.div>
              {aboutCfg.leadership_summary_items.map((item, idx) => (
                <motion.div
                  key={`${item.k}-${idx}`}
                  whileHover={{ x: 6, borderColor: 'rgba(198,241,53,0.45)' }}
                  className="rounded-2xl border border-white/10 bg-white/6 p-4 transition-colors"
                >
                  <small className="block text-[10px] font-extrabold tracking-widest text-white/50">
                    {item.k}
                  </small>
                  <b className="mt-1 block text-sm font-bold">
                    {item.v.replace('{university}', bundle.profile.university)}
                  </b>
                </motion.div>
              ))}
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4">
                <small className="block text-[10px] font-extrabold tracking-widest text-white/50">
                  {aboutCfg.leadership_team_label}
                </small>
                <div className="mt-2 flex items-center gap-2">
                  {aboutCfg.leadership_team_badges.map((av, idx) => (
                    <motion.span
                      key={`${av.t}-${idx}`}
                      whileHover={{ y: -4, scale: 1.15 }}
                      className="grid h-7 w-7 place-items-center rounded-full text-[10px] font-black text-[#101114]"
                      style={{ background: av.bg }}
                    >
                      {av.t}
                    </motion.span>
                  ))}
                  <span className="text-xs text-white/65 ml-1">
                    {aboutCfg.leadership_team_caption}
                  </span>
                </div>
              </div>
            </Reveal>

            <div className="lg:col-span-7 space-y-6">
              <SectionLabel num={sectionHeaders.pengalaman.num || '4'} tag={sectionHeaders.pengalaman.tag || 'Pengalaman & Pendidikan'} />
              <Reveal blur variant="right">
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
                  {sectionHeaders.pengalaman.heading_prefix}{' '}
                  {sectionHeaders.pengalaman.heading_highlight ? (
                    <span className="text-[#0061ff]">{sectionHeaders.pengalaman.heading_highlight}</span>
                  ) : null}
                </h2>
              </Reveal>

              {/* Dynamic Experiences */}
              {sortedExperiences.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#101114]/15 bg-white p-6 text-center text-xs sm:text-sm text-[#101114]/55">
                  {sectionHeaders.pengalaman_empty_text || 'Belum ada data pengalaman yang ditampilkan.'}
                </div>
              ) : (
                <div className="space-y-3.5">
                  {sortedExperiences.map((ex, idx) => (
                    <Reveal
                      key={ex.id}
                      delay={idx * 0.08}
                      variant="right"
                      className="rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs hover:border-[#0061ff]/35 hover:translate-x-1 transition-all"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold flex items-center gap-2">
                            <Briefcase className="h-4 w-4 text-[#0061ff]" />
                            {ex.role}
                          </h3>
                          <p className="text-xs font-semibold text-[#101114]/65 mt-0.5">
                            {ex.organization} · {ex.location}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#f3f3f5] px-3 py-1 text-[11px] font-extrabold text-[#101114]/75">
                          {ex.period}
                        </span>
                      </div>
                      {ex.bullets.length > 0 ? (
                        <ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-[#101114]/70 leading-relaxed list-disc pl-5">
                          {ex.bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      ) : null}
                    </Reveal>
                  ))}
                </div>
              )}

              {/* Dynamic Education */}
              {sortedEducation.length > 0 ? (
                <div className="space-y-3 pt-2">
                  {sortedEducation.map((ed, idx) => (
                    <Reveal
                      key={ed.id}
                      delay={idx * 0.06}
                      variant="pop"
                      className="rounded-2xl border border-[#0061ff]/20 bg-[#0061ff]/5 p-5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="text-base font-extrabold flex items-center gap-2 text-[#101114]">
                            <BookOpen className="h-4 w-4 text-[#0061ff]" />
                            {ed.institution}
                          </h3>
                          <p className="text-xs font-semibold text-[#101114]/70 mt-0.5">
                            {ed.degree} · {ed.location}
                          </p>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#0061ff]">
                          {ed.period}
                        </span>
                      </div>
                      {ed.details.length > 0 ? (
                        <ul className="mt-3 space-y-1 text-xs text-[#101114]/70 leading-relaxed list-disc pl-5">
                          {ed.details.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      ) : null}
                    </Reveal>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* ================= 5 PENCAPAIAN ================= */}
        <section id="pencapaian" className="mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <SectionLabel num={sectionHeaders.pencapaian.num || '5'} tag={sectionHeaders.pencapaian.tag || 'Pencapaian & Sertifikasi'} />
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <Reveal className="lg:col-span-7" blur variant="left">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                {sectionHeaders.pencapaian.heading_prefix}{' '}
                {sectionHeaders.pencapaian.heading_highlight ? (
                  <span className="text-[#0061ff]">{sectionHeaders.pencapaian.heading_highlight}</span>
                ) : null}
              </h2>
            </Reveal>
            <Reveal className="lg:col-span-5" delay={0.08} variant="right">
              <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                {sectionHeaders.pencapaian.description}
              </p>
            </Reveal>
          </div>

          {publishedAchievements.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-[#101114]/15 bg-white p-10 text-center text-sm font-semibold text-[#101114]/55">
              {sectionHeaders.pencapaian_empty_text || 'Belum ada pencapaian yang dipublikasikan.'}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              {publishedAchievements.map((ac, idx) => {
                const badge = inferAchievementBadge(ac.title);
                const color =
                  badge === 'Sertifikasi Nasional'
                    ? '#0061ff'
                    : badge === 'Penghargaan Kompetisi'
                      ? '#ff6a00'
                      : '#0bb5a0';
                const srcUrl = safeUrl(ac.source_url);
                return (
                  <TiltSpotlightCard
                    key={ac.id}
                    delay={idx * 0.08}
                    variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                    spotlightColor="rgba(0,97,255,0.12)"
                    className="group rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
                  >
                    <div className="flex gap-4">
                      <motion.div
                        whileHover={{ rotate: 12, scale: 1.12 }}
                        className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-white"
                        style={{ background: color }}
                      >
                        {badge === 'Penghargaan Kompetisi' ? (
                          <Trophy className="h-5 w-5" />
                        ) : (
                          <Award className="h-5 w-5" />
                        )}
                      </motion.div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full bg-[#f3f3f5] px-2.5 py-0.5 text-[10px] font-extrabold text-[#101114]/75">
                            {badge}
                          </span>
                          <span className="text-xs font-bold text-[#101114]/45">{ac.year}</span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold">{ac.title}</h3>
                        <div className="text-xs font-semibold text-[#101114]/60 mt-0.5">{ac.issuer}</div>
                        <p className="mt-2 text-xs text-[#101114]/65 leading-relaxed">{ac.description}</p>
                        {srcUrl ? (
                          <a
                            href={srcUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-[#0061ff] hover:underline"
                          >
                            {sectionHeaders.pencapaian_source_label || 'Lihat bukti / sumber'}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </TiltSpotlightCard>
                );
              })}
            </div>
          )}
        </section>

        {/* ================= 6 TENTANG ================= */}
        <section id="tentang" className="mx-auto max-w-6xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <Reveal variant="left" className="lg:col-span-5 rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-4 pb-5 border-b border-[#101114]/8">
                <motion.div
                  whileHover={{ scale: 1.08, rotate: -4 }}
                  className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#101114] text-white flex items-center justify-center text-2xl font-extrabold"
                >
                  {photoUrl ? (
                    <img
                      src={photoUrl}
                      alt={bundle.profile.full_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>
                      {initial}
                      <span className="text-[#c6f135]">.</span>
                    </span>
                  )}
                </motion.div>
                <div className="min-w-0">
                  <b className="block text-base font-extrabold truncate">{bundle.profile.full_name}</b>
                  <span className="block text-xs text-[#101114]/60 line-clamp-2">
                    {bundle.profile.headline}
                  </span>
                </div>
              </div>

              <div className="mt-4 divide-y divide-[#101114]/6 text-xs">
                {[
                  [aboutCfg.profile_field_labels.nickname, bundle.profile.nickname],
                  [aboutCfg.profile_field_labels.nim, bundle.profile.nim],
                  [aboutCfg.profile_field_labels.major, bundle.profile.major],
                  [aboutCfg.profile_field_labels.class_semester, bundle.profile.class_semester],
                  [aboutCfg.profile_field_labels.university, bundle.profile.university],
                  [aboutCfg.profile_field_labels.location, bundle.profile.location],
                ].map(([k, v], i) => (
                  <motion.div
                    key={k}
                    initial={{ opacity: 0, x: -12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 0.35, delay: i * 0.05 }}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <span className="text-[#101114]/55">{k}</span>
                    <b className="text-right font-bold text-[#101114]">{v}</b>
                  </motion.div>
                ))}
              </div>
              {safeUrl(aboutCfg.photo_url) ? (
                <div className="mt-5 overflow-hidden rounded-2xl border border-[#101114]/8 aspect-[16/10]">
                  <img
                    src={safeUrl(aboutCfg.photo_url)}
                    alt={`Foto pendukung ${bundle.profile.full_name}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : null}
            </Reveal>

            <div className="lg:col-span-7 space-y-5">
              <SectionLabel num={aboutCfg.header.num || '6'} tag={aboutCfg.header.tag || 'Tentang Saya'} />
              <Reveal blur variant="right">
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
                  {aboutCfg.header.heading_prefix}{' '}
                  {aboutCfg.header.heading_highlight ? (
                    <span className="text-[#0061ff]">{aboutCfg.header.heading_highlight}</span>
                  ) : null}
                </h2>
              </Reveal>
              <Reveal delay={0.08} variant="up" className="space-y-3">
                <p className="text-sm sm:text-base text-[#101114]/70 leading-relaxed">
                  {bundle.profile.summary}
                </p>
                {(aboutCfg.extra_paragraphs || []).map((para, pIdx) =>
                  para.trim() ? (
                    <p key={`extra-p-${pIdx}`} className="text-sm sm:text-base text-[#101114]/70 leading-relaxed">
                      {para}
                    </p>
                  ) : null
                )}
              </Reveal>
              <Reveal delay={0.14} variant="pop" className="flex flex-wrap gap-3 pt-1">
                <MagneticWrap>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={() => setCvModalOpen(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-[#0061ff] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-110 transition cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                    {aboutCfg.cv_button_label || 'Preview & Unduh CV Formal'}
                  </motion.button>
                </MagneticWrap>
                <MagneticWrap>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    onClick={handleCopyProfile}
                    className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#23252c] transition cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                    {aboutCfg.copy_profile_label || 'Salin Profil Singkat'}
                  </motion.button>
                </MagneticWrap>
              </Reveal>

              {/* Setup Strip */}
              {aboutCfg.setup_strip.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4">
                  {aboutCfg.setup_strip.map((st, i) => (
                    <Reveal
                      key={`${st.title}-${i}`}
                      delay={0.1 + i * 0.08}
                      variant={CYCLE_VARIANTS[i % CYCLE_VARIANTS.length]}
                      className="rounded-2xl border border-[#101114]/8 bg-white p-4 hover:border-[#0061ff]/35 transition-colors"
                    >
                      <small className="text-[10px] font-extrabold uppercase tracking-wider text-[#0061ff]">
                        {st.kicker}
                      </small>
                      <h4 className="text-xs font-extrabold mt-1">{st.title}</h4>
                      <ul className="mt-2 space-y-1 text-[11px] text-[#101114]/65">
                        {st.items.map((it, itIdx) => (
                          <li key={`${it}-${itIdx}`}>• {it}</li>
                        ))}
                      </ul>
                    </Reveal>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Principles with 3D Tilt */}
          {aboutCfg.principles.length > 0 ? (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {aboutCfg.principles.map((pr, idx) => (
                <TiltSpotlightCard
                  key={`${pr.title}-${idx}`}
                  delay={idx * 0.09}
                  variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                  spotlightColor="rgba(0,97,255,0.12)"
                  className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs"
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="text-xs text-[#ffb020] tracking-widest">★★★★★</div>
                      <blockquote className="mt-3 text-sm font-medium text-[#101114]/80 leading-relaxed">
                        {pr.quote}
                      </blockquote>
                    </div>
                    <div className="mt-5 flex items-center gap-3">
                      <span
                        className="grid h-8 w-8 place-items-center rounded-xl text-white"
                        style={{ background: pr.color }}
                      >
                        <Users className="h-4 w-4" />
                      </span>
                      <div>
                        <b className="block text-xs font-extrabold">{pr.title}</b>
                        <span className="text-[11px] text-[#101114]/55">{pr.sub}</span>
                      </div>
                    </div>
                  </div>
                </TiltSpotlightCard>
              ))}
            </div>
          ) : null}
        </section>

        {/* ================= 7 FAQ ================= */}
        <section id="faq" className="mx-auto max-w-4xl px-5 sm:px-6 pt-24 sm:pt-28 scroll-mt-20">
          <div className="text-center">
            <SectionLabel num={faqCfg.header.num || '7'} tag={faqCfg.header.tag || 'FAQ'} center />
            <Reveal blur variant="pop">
              <h2 className="mt-4 text-3xl sm:text-4xl font-extrabold tracking-tight">
                {faqCfg.header.heading_prefix}{' '}
                {faqCfg.header.heading_highlight ? (
                  <span className="text-[#0061ff]">{faqCfg.header.heading_highlight}</span>
                ) : null}
              </h2>
            </Reveal>
            {faqCfg.header.description ? (
              <Reveal delay={0.08}>
                <p className="mt-2 text-sm text-[#101114]/65">
                  {faqCfg.header.description}
                </p>
              </Reveal>
            ) : null}
          </div>

          {activeFaqItems.length > 0 ? (
            <div className="mt-8 space-y-3">
              {activeFaqItems.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <Reveal
                    key={`${item.q}-${idx}`}
                    delay={idx * 0.05}
                    variant={idx % 2 === 0 ? 'left' : 'right'}
                    className="rounded-2xl border border-[#101114]/10 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-bold text-sm sm:text-base cursor-pointer hover:bg-[#fbfbfc] transition"
                    >
                      <span>{item.q}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 45 : 0, scale: isOpen ? 1.1 : 1 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f3f3f5]"
                      >
                        <Plus className="h-4 w-4" />
                      </motion.span>
                    </button>
                    <AnimatePresence initial={false}>
                      {isOpen ? (
                        <motion.div
                          key="content"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: EASE_SMOOTH }}
                          className="overflow-hidden"
                        >
                          <p className="px-5 pb-4 text-xs sm:text-sm text-[#101114]/70 leading-relaxed">
                            {item.a}
                          </p>
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </Reveal>
                );
              })}
            </div>
          ) : null}
        </section>

        {/* ================= 8 KONTAK & BRIEF BUILDER ================= */}
        <ContactBriefSection bundle={bundle} notify={notify} />
      </main>

      {/* ================= FOOTER ================= */}
      <footer className="no-print border-t border-[#101114]/8 bg-white">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 py-10 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <a href="#atas" className="flex items-center gap-2.5">
              <span
                style={{ background: brandBgColor }}
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white"
              >
                {footerLogoUrl ? (
                  <img
                    src={footerLogoUrl}
                    alt={footerBrandName}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <>
                    {brandInitial}
                    <span style={{ color: brandDotColor }}>.</span>
                  </>
                )}
              </span>
              <span className="flex flex-col">
                <span className="font-extrabold text-sm">{footerBrandName}</span>
                {footerCfg.tagline?.trim() ? (
                  <span className="text-[11px] text-[#101114]/55">{footerCfg.tagline}</span>
                ) : null}
              </span>
            </a>

            <nav className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#101114]/70">
              {footerQuickLinks.map((l, idx) => (
                <a
                  key={`f-${l.href}-${idx}`}
                  href={l.href}
                  target={l.href.startsWith('http') ? '_blank' : undefined}
                  rel={l.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  className="hover:text-[#101114]"
                >
                  {l.label}
                </a>
              ))}
              {footerCfg.show_admin_link !== false ? (
                <button
                  type="button"
                  onClick={() => navigateTo('/admin')}
                  className="text-[#0061ff] hover:underline cursor-pointer"
                >
                  {footerCfg.admin_link_label || 'Admin'}
                </button>
              ) : null}
              {footerCfg.show_back_to_top ? (
                <a
                  href="#atas"
                  className="inline-flex items-center gap-1 rounded-full border border-[#101114]/15 px-3 py-1 text-[11px] font-bold text-[#101114]/80 hover:bg-[#f3f3f5] transition"
                >
                  <ArrowUp className="h-3 w-3" />
                  {footerCfg.back_to_top_label || 'Kembali ke atas'}
                </a>
              ) : null}
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#101114]/6 pt-5 text-xs text-[#101114]/55">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span>{footerCopyright}</span>
              {footerCfg.note_text?.trim() ? (
                <span className="text-[#101114]/45">{footerCfg.note_text}</span>
              ) : null}
            </div>
            {footerSocialLinks.length > 0 ? (
              <div className="flex flex-wrap gap-3">
                {footerSocialLinks.map((s) => (
                  <a
                    key={s.id}
                    href={s.href}
                    target={s.href.startsWith('mailto:') ? undefined : '_blank'}
                    rel={s.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                    title={s.handle ? `${s.platform} (${s.handle})` : s.platform}
                    className="inline-flex items-center gap-1.5 font-bold text-[#101114]/75 hover:text-[#0061ff]"
                  >
                    {s.imageUrl ? (
                      <img src={s.imageUrl} alt="" className="h-3.5 w-3.5 object-contain" />
                    ) : s.iconKey ? (
                      renderPresetIcon(s.iconKey, 'h-3.5 w-3.5')
                    ) : null}
                    <span>{s.platform}</span>
                    {s.handle ? (
                      <span className="font-normal text-[#101114]/50">{s.handle}</span>
                    ) : null}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </footer>

      {/* ================= PROJECT DETAIL MODAL ================= */}
      <AnimatePresence>
        {selectedProject ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              initial={{ opacity: 0, scale: 0.9, y: 26 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 18 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl"
            >
              <button
                type="button"
                aria-label="Tutup detail karya"
                onClick={() => setSelectedProject(null)}
                className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-[#f3f3f5] text-[#101114] hover:bg-[#101114] hover:text-white transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="pr-10">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                  <span className="rounded-full bg-[#0061ff]/10 px-3 py-1 text-[#0061ff]">
                    {selectedProject.category}
                  </span>
                  <span className="text-[#101114]/50">{selectedProject.year}</span>
                </div>
                <h3 className="mt-3 text-2xl font-extrabold tracking-tight">
                  {selectedProject.title}
                </h3>
              </div>

              <div className="mt-4">
                <ProjectVisualCard project={selectedProject} />
              </div>

              <p className="mt-4 text-sm text-[#101114]/75 leading-relaxed">
                {selectedProject.summary}
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl bg-[#f3f3f5] p-3">
                  <span className="block text-[10px] font-bold uppercase text-[#101114]/45">Peran</span>
                  <b className="font-bold">{selectedProject.role}</b>
                </div>
                <div className="rounded-xl bg-[#f3f3f5] p-3">
                  <span className="block text-[10px] font-bold uppercase text-[#101114]/45">Klien / Konteks</span>
                  <b className="font-bold">{selectedProject.client}</b>
                </div>
                <div className="rounded-xl bg-[#f3f3f5] p-3">
                  <span className="block text-[10px] font-bold uppercase text-[#101114]/45">Tools</span>
                  <b className="font-bold">{selectedProject.tools}</b>
                </div>
              </div>

              {selectedProject.highlights.length > 0 ? (
                <ul className="mt-4 space-y-1.5 text-xs sm:text-sm text-[#101114]/75 list-disc pl-5">
                  {selectedProject.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProject(null);
                    setCvModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0061ff] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                >
                  <FileText className="h-4 w-4" />
                  {footerCfg.project_modal_cv_label || 'Lihat di CV Formal'}
                </button>
                {safeUrl(selectedProject.demo_url) ? (
                  <a
                    href={safeUrl(selectedProject.demo_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#23252c]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {footerCfg.project_modal_open_label || 'Buka Karya'}
                  </a>
                ) : null}
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="rounded-full border border-[#101114]/15 px-4 py-2.5 text-xs font-bold text-[#101114] hover:bg-[#f3f3f5] cursor-pointer"
                >
                  {footerCfg.project_modal_close_label || 'Tutup'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ================= FORMAL CV MODAL ================= */}
      <AnimatePresence>
        {cvModalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCvModalOpen(false)}
            className="fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-xs overflow-y-auto p-3 sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Preview CV Formal A4"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.25, ease: EASE_SMOOTH }}
              onClick={(e) => e.stopPropagation()}
              className="mx-auto w-full max-w-[230mm] rounded-3xl bg-[#eceef2] p-3 sm:p-6 shadow-2xl"
            >
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 border border-[#101114]/10">
                <div>
                  <b className="block text-sm font-extrabold">
                    {footerCfg.cv_modal_title || 'CV Formal Otomatis (A4 Hitam-Putih ATS)'}
                  </b>
                  <span className="text-[11px] text-[#101114]/55">
                    {footerCfg.cv_modal_subtitle ||
                      'Header rata kiri · Sinkron langsung dengan data Supabase & tab CV Formal /admin'}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={triggerPrintFormalCv}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0061ff] px-4 py-2 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Simpan PDF / Cetak A4
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadFormalCvDoc(bundle)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-4 py-2 text-xs font-bold text-white hover:bg-[#23252c] cursor-pointer"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Unduh Word (.doc)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCvModalOpen(false)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#101114]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#101114] hover:bg-[#f3f3f5] cursor-pointer"
                  >
                    Tutup ×
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <FormalCvSheet bundle={bundle} sheetId="cv-print-sheet" />
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ================= TOAST STACK ================= */}
      <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className={`rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold shadow-lg ${
                t.kind === 'success'
                  ? 'bg-[#101114] text-white'
                  : t.kind === 'error'
                    ? 'bg-[#b71c1c] text-white'
                    : 'bg-white text-[#101114] border border-[#101114]/15'
              }`}
            >
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
