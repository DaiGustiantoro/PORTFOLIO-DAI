import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FileText,
  Layers,
  Menu,
  PenTool,
  Plus,
  Printer,
  Sparkles,
  Trophy,
  Users,
  Video,
  X,
} from 'lucide-react';
import { CvScaleFrame } from '../components/cv/CvScaleFrame';
import { FormalCvSheet } from '../components/cv/FormalCvSheet';
import { ContactBriefSection } from '../components/portfolio/ContactBriefSection';
import { HangingChips } from '../components/portfolio/HangingChips';
import {
  CAROUSEL_SLIDE_CLASS,
  HorizontalCarousel,
} from '../components/portfolio/HorizontalCarousel';
import { ColorGradingLab, TimelineStudio } from '../components/portfolio/InteractiveLabs';
import {
  AnimatedCounter,
  BackToTopButton,
  CursorAura,
  EASE_SMOOTH,
  MagneticWrap,
  ParallaxAccent,
  Reveal,
  ScrollLine,
  SectionLabel,
  TiltSpotlightCard,
  VIEWPORT_ONCE,
  WordReveal,
  type RevealVariant,
} from '../components/portfolio/MotionPrimitives';
import { ProjectCategoryBadge } from '../components/portfolio/ProjectCategoryBadge';
import { ProjectDetailModal } from '../components/portfolio/ProjectDetailModal';
import { ProjectVisualCard } from '../components/portfolio/ProjectVisualCard';
import { collectProjectCategories, isSameCategory } from '../lib/projectCategories';
import {
  formatFooterCopyright,
  sanitizeNavOrAnchorHref,
  sanitizePublicContactCopy,
  sanitizeSocialHref,
} from '../lib/contactBriefHelpers';
import { downloadFormalCvDoc, triggerPrintFormalCv } from '../lib/cvExport';
import { sanitizePublicCvLabel } from '../lib/cvSettings';
import { renderPresetIcon } from '../lib/iconRegistry';
import {
  FAQ_ITEMS,
  PRINCIPLES_LIST,
  SERVICES_LIST,
  SETUP_STRIP,
  WORKFLOW_STEPS,
} from '../lib/portfolioContent';
import { navigateTo } from '../lib/router';
import { DEFAULT_SKILL_CARDS } from '../lib/siteContent';
import { useSiteContent } from '../lib/SiteContentContext';
import {
  computePortfolioStats,
  inferAchievementBadge,
  resolveMetricCardMeta,
} from '../lib/statsHelpers';
import { safeUrl } from '../lib/supabase';
import type { PortfolioBundle, ProjectRow } from '../lib/types';

interface ToastItem {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

const CYCLE_VARIANTS: RevealVariant[] = ['pop', 'tilt', 'flip', 'pop'];

export function PortfolioPage({
  bundle,
  loading = false,
}: {
  bundle: PortfolioBundle;
  loading?: boolean;
}) {
  const headerRef = useRef<HTMLElement | null>(null);
  const mainRef = useRef<HTMLElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const alurGridRef = useRef<HTMLDivElement | null>(null);
  const expGridRef = useRef<HTMLDivElement | null>(null);
  const tentangRef = useRef<HTMLElement | null>(null);
  const scrollSpyLockRef = useRef<{ href: string; until: number } | null>(null);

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
  const heroGridY = useTransform(heroScroll, [0, 1], [0, 56]);
  const heroCardsY = useTransform(heroScroll, [0, 1], [0, -34]);
  const heroTitleY = useTransform(heroScroll, [0, 1], [0, -24]);

  const { scrollYProgress: tentangScroll } = useScroll({
    target: tentangRef,
    offset: ['start end', 'end start'],
  });
  const tentangCardY = useTransform(tentangScroll, [0, 1], [12, -12]);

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
  const [activeNavHref, setActiveNavHref] = useState<string>('');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('__ALL__');
  const [selectedProject, setSelectedProject] = useState<ProjectRow | null>(null);
  const [cvModalOpen, setCvModalOpen] = useState(false);
  const [cvOverflowPx, setCvOverflowPx] = useState(0);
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

  const lockActiveNav = useCallback((href: string, durationMs = 950) => {
    setActiveNavHref(href);
    scrollSpyLockRef.current = { href, until: Date.now() + durationMs };
  }, []);

  // Lacak seksi aktif di navbar menggunakan garis patokan baca (rAF-throttled scroll + resize)
  useEffect(() => {
    const hashHrefs = activeNavLinks
      .map((l) => l.href)
      .filter((href) => href.startsWith('#') && href.length > 1);

    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const scrollY = window.scrollY;
      setNavScrolled(scrollY > 36);

      const lock = scrollSpyLockRef.current;
      if (lock) {
        if (Date.now() < lock.until) {
          setActiveNavHref((prev) => (prev === lock.href ? prev : lock.href));
          return;
        }
        scrollSpyLockRef.current = null;
      }

      const items = hashHrefs
        .map((href) => {
          const el = document.getElementById(href.slice(1));
          if (!el) return null;
          const rect = el.getBoundingClientRect();
          return { href, top: rect.top, bottom: rect.bottom };
        })
        .filter((item): item is { href: string; top: number; bottom: number } => item !== null)
        .sort((a, b) => a.top - b.top);

      if (items.length === 0) {
        setActiveNavHref('');
        return;
      }

      // Garis patokan baca di area atas-tengah viewport (~28% tinggi layar & minimal navbarBottom + 80px)
      const navBottom = headerRef.current?.getBoundingClientRect().bottom ?? 76;
      const probeY = Math.max(navBottom + 80, Math.round(window.innerHeight * 0.28));

      // Jika sudah mentok di dasar halaman, aktifkan menu terakhir (#kontak)
      const docHeight = document.documentElement.scrollHeight;
      if (scrollY + window.innerHeight >= docHeight - 24) {
        const lastHref = items[items.length - 1].href;
        setActiveNavHref((prev) => (prev === lastHref ? prev : lastHref));
        return;
      }

      // Jika masih di area Hero (sebelum seksi pertama menyentuh garis patokan), sembunyikan garis aktif
      if (items[0].top > probeY) {
        setActiveNavHref((prev) => (prev === '' ? prev : ''));
        return;
      }

      // Pilih seksi yang menutupi garis patokan; fallback ke seksi terakhir yang top-nya sudah melewati garis patokan
      let nextActive = items[0].href;
      const covering = items.find((item) => item.top <= probeY && item.bottom > probeY);
      if (covering) {
        nextActive = covering.href;
      } else {
        for (const item of items) {
          if (item.top <= probeY) {
            nextActive = item.href;
          } else {
            break;
          }
        }
      }

      setActiveNavHref((prev) => (prev === nextActive ? prev : nextActive));
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    const releaseLockOnManualScroll = () => {
      if (scrollSpyLockRef.current) {
        scrollSpyLockRef.current = null;
        scheduleUpdate();
      }
    };

    const releaseLockOnKey = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'PageUp' ||
        e.key === 'PageDown' ||
        e.key === 'Home' ||
        e.key === 'End' ||
        e.key === ' '
      ) {
        releaseLockOnManualScroll();
      }
    };

    // Lepas kunci saat smooth scroll selesai agar state sinkron dengan posisi akhir
    let unlockTimer = window.setTimeout(() => {
      if (scrollSpyLockRef.current && Date.now() >= scrollSpyLockRef.current.until) {
        scrollSpyLockRef.current = null;
        scheduleUpdate();
      }
    }, 1000);

    const onScroll = () => {
      scheduleUpdate();
      if (scrollSpyLockRef.current) {
        window.clearTimeout(unlockTimer);
        unlockTimer = window.setTimeout(() => {
          scrollSpyLockRef.current = null;
          scheduleUpdate();
        }, 180);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('wheel', releaseLockOnManualScroll, { passive: true });
    window.addEventListener('touchmove', releaseLockOnManualScroll, { passive: true });
    window.addEventListener('keydown', releaseLockOnKey);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mainRef.current) {
      resizeObserver = new ResizeObserver(() => scheduleUpdate());
      resizeObserver.observe(mainRef.current);
    }

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.clearTimeout(unlockTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('wheel', releaseLockOnManualScroll);
      window.removeEventListener('touchmove', releaseLockOnManualScroll);
      window.removeEventListener('keydown', releaseLockOnKey);
      resizeObserver?.disconnect();
    };
  }, [activeNavLinks, loading, bundle.projects.length, bundle.achievements.length, bundle.experiences.length, bundle.education.length, bundle.skills_grouped.length]);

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

  const categories = useMemo(
    () => ['__ALL__', ...collectProjectCategories(sortedProjects)],
    [sortedProjects]
  );

  const effectiveFilter = categories.includes(activeFilter) ? activeFilter : '__ALL__';

  const filteredProjects = useMemo(() => {
    if (effectiveFilter === '__ALL__') return sortedProjects;
    return sortedProjects.filter((p) => isSameCategory(p.category, effectiveFilter));
  }, [sortedProjects, effectiveFilter]);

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

  const portfolioStats = useMemo(() => computePortfolioStats(bundle), [bundle]);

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
        ref={headerRef}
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
          <a
            href="#atas"
            onClick={() => lockActiveNav('')}
            className="group flex items-center gap-2.5 shrink-0"
          >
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
            {activeNavLinks.map((l, idx) => {
              const isActive = l.href.startsWith('#') && activeNavHref === l.href;
              return (
                <motion.a
                  key={`${l.href}-${idx}`}
                  href={safeUrl(l.href) || (l.href.startsWith('#') ? l.href : '#atas')}
                  onClick={() => {
                    if (l.href.startsWith('#') && l.href.length > 1) {
                      lockActiveNav(l.href);
                    }
                  }}
                  whileHover={{ y: -1.5 }}
                  whileTap={{ scale: 0.95 }}
                  className={`relative rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                    isActive
                      ? 'text-[#0061ff]'
                      : 'text-[#101114]/70 hover:bg-[#f3f3f5] hover:text-[#101114]'
                  }`}
                >
                  <span className="relative inline-block">
                    {l.label}
                    {isActive ? (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="pointer-events-none absolute inset-x-0 -bottom-1 h-0.5 rounded-full bg-[#0061ff]"
                      />
                    ) : null}
                  </span>
                </motion.a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <motion.a
              href="#kontak"
              onClick={() => lockActiveNav('#kontak')}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#101114]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#101114] hover:border-[#0061ff]/40 hover:text-[#0061ff] transition"
            >
              <span>Hubungi Aku</span>
            </motion.a>
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.94 }}
              onClick={() => setCvModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#101114] px-3.5 sm:px-4 py-2 text-xs font-bold text-white hover:bg-[#0061ff] transition cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>{sanitizePublicCvLabel(navCfg.cv_button_label, 'CV')}</span>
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
                    onClick={() => {
                      if (l.href.startsWith('#') && l.href.length > 1) {
                        lockActiveNav(l.href);
                      }
                      setDrawerOpen(false);
                    }}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-bold text-[#101114]/80 hover:bg-[#f3f3f5]"
                  >
                    {l.label}
                  </a>
                ))}
              </div>
              <a
                href="#kontak"
                onClick={() => {
                  lockActiveNav('#kontak');
                  setDrawerOpen(false);
                }}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0061ff] px-4 py-2.5 text-sm font-bold text-white hover:brightness-110 transition"
              >
                <span>Hubungi Aku</span>
                <ArrowRight className="h-4 w-4" />
              </a>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.header>

      <main ref={mainRef} className="no-print">
        {/* ================= HERO ================= */}
        <section
          ref={heroRef}
          className="relative overflow-hidden pt-24 sm:pt-28 pb-12 sm:pb-16 min-h-[600px] lg:min-h-[640px] flex items-center"
        >
          {/* Ambient Moving Parallax Grid + Gradient Orbs + Cursor Aura */}
          <motion.div
            style={{ y: heroGridY }}
            aria-hidden="true"
            className="hero-subtle-grid pointer-events-none absolute inset-0 z-0 opacity-80"
          />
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
                    {sanitizePublicContactCopy(heroCfg.cta_primary_label)}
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
                    {sanitizePublicCvLabel(heroCfg.cta_cv_label, 'Unduh CV')}
                  </motion.button>
                </MagneticWrap>
                <MagneticWrap>
                  <motion.a
                    href={safeUrl(heroCfg.cta_secondary_href) || (heroCfg.cta_secondary_href.startsWith('#') ? heroCfg.cta_secondary_href : '#kontak')}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    className="group inline-flex items-center gap-2 rounded-full border border-[#101114]/15 bg-white px-6 py-3 text-sm font-bold text-[#101114] hover:bg-[#f3f3f5] transition"
                  >
                    {sanitizePublicContactCopy(heroCfg.cta_secondary_label, 'Hubungi Aku')}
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
              className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 text-left"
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
        <section className="relative mx-auto max-w-6xl px-5 sm:px-6 pt-8 pb-12">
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
              const meta = resolveMetricCardMeta(m, portfolioStats);
              const cardContent = (
                <TiltSpotlightCard
                  delay={idx * 0.08}
                  variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                  spotlightColor={m.spot}
                  className={`group h-full rounded-3xl border border-[#101114]/8 bg-white p-6 shadow-xs transition-all ${
                    meta.route
                      ? 'cursor-pointer hover:-translate-y-1 hover:border-[#0061ff]/40 hover:shadow-md'
                      : ''
                  }`}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="text-4xl font-black tracking-tight text-[#101114] tabular-nums">
                        {loading ? (
                          <span className="inline-block h-9 w-14 animate-pulse rounded-xl bg-[#101114]/10" />
                        ) : (
                          <AnimatedCounter target={meta.value} suffix={meta.suffix} ready={!loading} />
                        )}
                      </div>
                      <b className="mt-2 block text-sm font-extrabold group-hover:text-[#0061ff] transition-colors">
                        {meta.title}
                      </b>
                      <p className="mt-1 text-xs text-[#101114]/55 leading-relaxed">{m.desc}</p>
                    </div>
                    {meta.route ? (
                      <div className="mt-4 pt-3 border-t border-[#101114]/8 flex items-center justify-between text-xs font-extrabold text-[#0061ff]">
                        <span>Lihat detail</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                      </div>
                    ) : null}
                  </div>
                </TiltSpotlightCard>
              );

              return meta.route ? (
                <a
                  key={m.id || m.title}
                  href={meta.route}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(meta.route!);
                  }}
                  className="block h-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0061ff] rounded-3xl"
                >
                  {cardContent}
                </a>
              ) : (
                <div key={m.id || m.title} className="h-full">
                  {cardContent}
                </div>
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
        <section id="karya" className="relative mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
          <ParallaxAccent
            rangeY={[-36, 36]}
            rangeRotate={[-24, 24]}
            className="hidden lg:block absolute -left-8 top-32 h-14 w-14 rounded-full bg-[#c6f135]/40 blur-[1px]"
          >
            <div className="h-full w-full" />
          </ParallaxAccent>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionLabel num={sectionHeaders.karya.num || '1'} tag={sectionHeaders.karya.tag || 'Karya Pilihan'} />
            <a
              href="/proyek"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/proyek');
              }}
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#101114]/12 bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#0061ff] shadow-xs hover:border-[#0061ff]/40 hover:bg-[#0061ff]/5 transition"
            >
              <span>Lihat semua</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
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
                : sortedProjects.filter((p) => isSameCategory(p.category, cat)).length;
              const active = effectiveFilter === cat;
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

          {/* Works Horizontal Carousel with 3D Tilt + Spotlight */}
          {filteredProjects.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-[#101114]/15 bg-white p-10 text-center text-sm font-semibold text-[#101114]/55">
              {sectionHeaders.karya_empty_text || 'Belum ada karya pada kategori ini.'}
            </div>
          ) : (
            <Reveal className="mt-6" variant="up">
              <HorizontalCarousel
                itemCount={filteredProjects.length}
                resetKey={effectiveFilter}
                label="Karya Pilihan"
              >
                {filteredProjects.map((project, idx) => (
                  <motion.div
                    key={project.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={VIEWPORT_ONCE}
                    transition={{ duration: 0.4, delay: Math.min(idx, 3) * 0.06, ease: EASE_SMOOTH }}
                    className={CAROUSEL_SLIDE_CLASS}
                  >
                    <TiltSpotlightCard
                      immediate
                      maxTilt={6}
                      spotlightColor="rgba(0, 97, 255, 0.13)"
                      onClick={() => setSelectedProject(project)}
                      className="group w-full h-full cursor-pointer rounded-3xl border border-[#101114]/10 bg-white p-4 shadow-xs hover:border-[#0061ff]/40 transition-colors"
                    >
                      <div className="flex h-full flex-col">
                        <ProjectVisualCard project={project} />
                        <div className="mt-3.5 flex items-center justify-between gap-2 text-[11px] font-bold">
                          <ProjectCategoryBadge category={project.category} />
                          <span className="text-[#101114]/45 shrink-0">{project.year}</span>
                        </div>
                        <h3 className="mt-2 text-base font-extrabold tracking-tight group-hover:text-[#0061ff] transition-colors">
                          {project.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-[#101114]/60 leading-relaxed line-clamp-2 flex-1">
                          {project.summary}
                        </p>
                        <div className="mt-3.5 flex items-center justify-between border-t border-[#101114]/8 pt-3 text-xs font-bold text-[#101114]/75">
                          <span className="truncate">{project.role}</span>
                          <span className="inline-flex items-center gap-1 text-[#0061ff] shrink-0">
                            {sectionHeaders.karya_detail_label || 'Detail'}
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      </div>
                    </TiltSpotlightCard>
                  </motion.div>
                ))}
              </HorizontalCarousel>
            </Reveal>
          )}
        </section>

        {/* ================= 1B LAB COLOR GRADING ================= */}
        <ColorGradingLab />

        {/* ================= 2 KEAHLIAN ================= */}
        <section id="keahlian" className="relative mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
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

          {/* Skill Cards: Bidang + Level/Peran + Tools/Fokus + Bukti Karya (no percentage bars) */}
          <div className="mt-8 space-y-5">
            <Reveal variant="up" className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg sm:text-xl font-extrabold tracking-tight">
                {workflowCfg.skill_cards_title ||
                  sectionHeaders.keahlian_creative_bars_title ||
                  'Keahlian, Tools & Bukti Karya'}
              </h3>
            </Reveal>

            <Reveal variant="up">
              <HorizontalCarousel
                itemCount={
                  (workflowCfg.skill_cards && workflowCfg.skill_cards.length > 0
                    ? workflowCfg.skill_cards
                    : DEFAULT_SKILL_CARDS
                  ).length
                }
                label="Keahlian, Tools & Bukti Karya"
              >
                {(workflowCfg.skill_cards && workflowCfg.skill_cards.length > 0
                  ? workflowCfg.skill_cards
                  : DEFAULT_SKILL_CARDS
                ).map((card, cIdx) => {
                  const accent = /^#[0-9a-fA-F]{6}$/.test((card.color || '').trim())
                    ? card.color.trim()
                    : '#0061ff';
                  const toolChips = (card.tools || '')
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean);
                  const isFokus = card.tools_label === 'Fokus';
                  return (
                    <motion.div
                      key={card.id || `${card.title}-${cIdx}`}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.4, delay: Math.min(cIdx, 3) * 0.06, ease: EASE_SMOOTH }}
                      className={CAROUSEL_SLIDE_CLASS}
                    >
                      <TiltSpotlightCard
                        immediate
                        spotlightColor={`${accent}22`}
                        className="group w-full h-full rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs flex flex-col hover:border-[#0061ff]/35 transition-colors"
                      >
                        <div className="flex h-full flex-col justify-between gap-4">
                          <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ background: accent }}
                              />
                              <span
                                className="badge-shimmer rounded-full px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight"
                                style={{
                                  background: `${accent}18`,
                                  color: accent,
                                }}
                              >
                                {card.badge}
                              </span>
                            </div>

                            <h4 className="text-base font-extrabold leading-snug text-[#101114]">
                              {card.title}
                            </h4>

                            <div className="space-y-1.5">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#101114]/45">
                                {isFokus ? 'Fokus' : 'Tools'}
                              </div>
                              {isFokus ? (
                                <p className="text-xs font-semibold text-[#101114]/80 leading-relaxed">
                                  {card.tools}
                                </p>
                              ) : (
                                <div className="flex flex-wrap gap-1.5">
                                  {toolChips.map((tool, tIdx) => (
                                    <motion.span
                                      key={`${tool}-${tIdx}`}
                                      whileHover={{ y: -2, scale: 1.05 }}
                                      transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                                      className="rounded-full border border-[#101114]/10 bg-[#fbfbfc] px-2.5 py-0.5 text-[11px] font-bold text-[#101114]/80 hover:border-[#0061ff]/35 hover:text-[#0061ff] transition-colors cursor-default"
                                    >
                                      {tool}
                                    </motion.span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="border-t border-[#101114]/8 pt-3 space-y-1">
                            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#101114]/45">
                              Bukti Karya
                            </div>
                            <p className="text-xs text-[#101114]/70 leading-relaxed">
                              {card.evidence}
                            </p>
                          </div>
                        </div>
                      </TiltSpotlightCard>
                    </motion.div>
                  );
                })}
              </HorizontalCarousel>
            </Reveal>

            {/* Supabase skills_grouped compatibility block (clean badges, no percentages) */}
            {bundle.skills_grouped.length > 0 ? (
              <Reveal
                delay={0.08}
                variant="up"
                className="rounded-3xl border border-[#101114]/10 bg-white p-4 sm:p-5 shadow-xs space-y-3"
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#101114]/55">
                  {sectionHeaders.keahlian_tech_bars_title || 'Ringkasan Kategori Keahlian'}
                </div>
                <div
                  className={`grid grid-cols-1 gap-3 items-stretch ${
                    bundle.skills_grouped.length === 1
                      ? ''
                      : bundle.skills_grouped.length === 2
                        ? 'sm:grid-cols-2'
                        : bundle.skills_grouped.length === 3
                          ? 'sm:grid-cols-2 lg:grid-cols-3'
                          : 'sm:grid-cols-2 lg:grid-cols-4'
                  }`}
                >
                  {[...bundle.skills_grouped]
                    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
                    .map((grp, gIdx, arr) => {
                      const items = (grp.items || '')
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const isLast = gIdx === arr.length - 1;
                      const spanClass =
                        arr.length === 3 && isLast
                          ? 'sm:col-span-2 lg:col-span-1'
                          : arr.length > 4 && arr.length % 2 === 1 && isLast
                            ? 'sm:col-span-2 lg:col-span-1'
                            : '';
                      return (
                        <div
                          key={grp.id}
                          className={`rounded-2xl border border-[#101114]/8 bg-[#fbfbfc] p-3.5 space-y-2 ${spanClass}`}
                        >
                          <div className="text-xs font-extrabold text-[#101114]">{grp.label}</div>
                          <div className="flex flex-wrap gap-1.5">
                            {items.map((it, idx) => (
                              <motion.span
                                key={`${grp.id}-${idx}`}
                                whileHover={{ y: -2, scale: 1.04 }}
                                transition={{ type: 'spring', stiffness: 400, damping: 22 }}
                                className="rounded-full bg-white border border-[#101114]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#101114]/75 hover:border-[#0061ff]/35 hover:text-[#0061ff] transition-colors cursor-default"
                              >
                                {it}
                              </motion.span>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </Reveal>
            ) : null}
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
                          className="inline-flex items-center gap-2 rounded-full border border-[#101114]/8 bg-[#fbfbfc] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap hover:-translate-y-0.5 hover:scale-105 hover:border-[#0061ff]/35 hover:shadow-xs transition-all cursor-default"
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
        <section id="alur" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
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
            <div ref={alurGridRef} className="relative mt-8">
              {activeWorkflowSteps.length > 1 ? (
                <div aria-hidden="true" className="hidden lg:block pointer-events-none absolute top-9 left-8 right-8 h-[2px] rounded-full bg-[#101114]/8">
                  <ScrollLine
                    targetRef={alurGridRef}
                    axis="x"
                    className="block h-full w-full rounded-full bg-gradient-to-r from-[#0061ff] via-[#6c5cff] to-[#c6f135]"
                  />
                </div>
              ) : null}
              <div
                className={`relative z-10 grid grid-cols-1 gap-4 items-stretch ${
                  activeWorkflowSteps.length === 1
                    ? ''
                    : activeWorkflowSteps.length === 2
                      ? 'sm:grid-cols-2'
                      : activeWorkflowSteps.length === 3
                        ? 'sm:grid-cols-2 lg:grid-cols-3'
                        : 'sm:grid-cols-2 lg:grid-cols-4'
                }`}
              >
                {activeWorkflowSteps.map((st, idx) => {
                  const iconImg = safeUrl(st.image_url);
                  const spanClass =
                    activeWorkflowSteps.length === 3 && idx === 2
                      ? 'sm:col-span-2 lg:col-span-1'
                      : '';
                  return (
                    <TiltSpotlightCard
                      key={`${st.num}-${idx}`}
                      delay={idx * 0.08}
                      variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                      spotlightColor="rgba(0,97,255,0.12)"
                      className={`group rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs flex flex-col justify-between hover:border-[#0061ff]/40 transition-colors ${spanClass}`}
                    >
                      <div className="flex h-full flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex h-7 min-w-7 px-2 items-center justify-center rounded-full bg-[#f3f3f5] text-[11px] font-black tracking-widest text-[#101114]/65 transition-all group-hover:scale-110 group-hover:bg-[#0061ff] group-hover:text-white">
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
          <div className="mt-12 sm:mt-14 overflow-hidden bg-[#c6f135] py-3.5 text-[#142006]">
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
        <section id="layanan" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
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
            <div
              className={`mt-8 grid grid-cols-1 gap-4 items-stretch ${
                workflowCfg.services.length === 1
                  ? ''
                  : workflowCfg.services.length === 2
                    ? 'sm:grid-cols-2'
                    : workflowCfg.services.length === 3
                      ? 'sm:grid-cols-2 lg:grid-cols-3'
                      : 'sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {workflowCfg.services.map((sv, idx) => (
                <TiltSpotlightCard
                  key={sv.id || `sv-${idx}`}
                  delay={idx * 0.08}
                  variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                  spotlightColor="rgba(0,97,255,0.12)"
                  className={`rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs ${
                    workflowCfg.services.length === 3 && idx === 2 ? 'sm:col-span-2 lg:col-span-1' : ''
                  }`}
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
                        {workflowCfg.services_cta_label || 'Hubungi Aku →'}
                      </a>
                    </div>
                  </div>
                </TiltSpotlightCard>
              ))}
            </div>
          ) : null}
        </section>

        {/* ================= 4 PENGALAMAN & PENDIDIKAN ================= */}
        <section id="pengalaman" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
          {/* Full-width Header (no dead left column) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionLabel
              num={sectionHeaders.pengalaman.num || '4'}
              tag={sectionHeaders.pengalaman.tag || 'Pengalaman & Pendidikan'}
            />
            <a
              href="/pengalaman"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/pengalaman');
              }}
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#101114]/12 bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#0061ff] shadow-xs hover:border-[#0061ff]/40 hover:bg-[#0061ff]/5 transition"
            >
              <span>Lihat semua</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
            <Reveal className="lg:col-span-7" blur variant="left">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08]">
                {sectionHeaders.pengalaman.heading_prefix}{' '}
                {sectionHeaders.pengalaman.heading_highlight ? (
                  <span className="text-[#0061ff]">{sectionHeaders.pengalaman.heading_highlight}</span>
                ) : null}
              </h2>
            </Reveal>
            {sectionHeaders.pengalaman.description ? (
              <Reveal className="lg:col-span-5" delay={0.08} variant="right">
                <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                  {sectionHeaders.pengalaman.description}
                </p>
              </Reveal>
            ) : null}
          </div>

          {/* Full-width Compact Dark Leadership Summary Strip */}
          <Reveal
            variant="up"
            className="mt-6 rounded-3xl bg-[#101114] p-5 sm:p-6 text-white shadow-lg"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-stretch">
              {aboutCfg.leadership_summary_items.map((item, idx) => (
                <motion.div
                  key={`${item.k}-${idx}`}
                  whileHover={{ y: -2, borderColor: 'rgba(198,241,53,0.45)' }}
                  className="rounded-2xl border border-white/10 bg-white/6 p-4 flex flex-col justify-between transition-colors"
                >
                  <small className="block text-[10px] font-extrabold tracking-widest text-white/50">
                    {item.k}
                  </small>
                  <b className="mt-1.5 block text-sm font-bold leading-snug">
                    {item.v.replace('{university}', bundle.profile.university)}
                  </b>
                </motion.div>
              ))}
              <div className="rounded-2xl border border-white/10 bg-white/6 p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <small className="block text-[10px] font-extrabold tracking-widest text-white/50">
                    {aboutCfg.leadership_team_label}
                  </small>
                  <span className="grid h-6 w-6 place-items-center rounded-lg bg-[#c6f135] text-[#142006]">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <div className="flex items-center -space-x-1.5">
                    {aboutCfg.leadership_team_badges.map((av, idx) => (
                      <motion.span
                        key={`${av.t}-${idx}`}
                        whileHover={{ y: -3, scale: 1.12 }}
                        className="grid h-7 w-7 place-items-center rounded-full border-2 border-[#101114] text-[10px] font-black text-[#101114]"
                        style={{ background: av.bg }}
                      >
                        {av.t}
                      </motion.span>
                    ))}
                  </div>
                  <span className="text-xs text-white/70">
                    {aboutCfg.leadership_team_caption}
                  </span>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Balanced 2-Column Experiences Grid with Scroll Progress Line */}
          <div className="mt-5">
            {sortedExperiences.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#101114]/15 bg-white p-6 text-center text-xs sm:text-sm text-[#101114]/55">
                {sectionHeaders.pengalaman_empty_text || 'Belum ada data pengalaman yang ditampilkan.'}
              </div>
            ) : (
              <div ref={expGridRef} className="relative pl-4 sm:pl-5">
                <span
                  aria-hidden="true"
                  className="absolute left-1 top-2 bottom-2 w-[2px] rounded-full bg-[#101114]/8"
                />
                <ScrollLine
                  targetRef={expGridRef}
                  axis="y"
                  className="absolute left-1 top-2 bottom-2 w-[2px] rounded-full bg-gradient-to-b from-[#0061ff] via-[#6c5cff] to-[#c6f135]"
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {sortedExperiences.map((ex, idx) => {
                    const isOddLast =
                      sortedExperiences.length % 2 === 1 && idx === sortedExperiences.length - 1;
                    return (
                      <motion.div
                        key={ex.id}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={VIEWPORT_ONCE}
                        transition={{ duration: 0.42, delay: Math.min(idx, 5) * 0.05, ease: EASE_SMOOTH }}
                        className={`flex h-full flex-col rounded-2xl border border-[#101114]/10 bg-white p-5 shadow-xs hover:-translate-y-0.5 hover:border-[#0061ff]/40 hover:shadow-md transition-all ${
                          isOddLast ? 'md:col-span-2' : ''
                        }`}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-base font-extrabold flex items-start gap-2 leading-snug">
                              <Briefcase className="h-4 w-4 text-[#0061ff] shrink-0 mt-0.5" />
                              <span>{ex.role}</span>
                            </h3>
                            <p className="text-xs font-semibold text-[#101114]/65 mt-0.5">
                              {ex.organization}
                              {ex.location ? ` · ${ex.location}` : ''}
                            </p>
                          </div>
                          <span className="self-start rounded-full bg-[#f3f3f5] px-3 py-1 text-[11px] font-extrabold text-[#101114]/75 shrink-0 whitespace-nowrap">
                            {ex.period}
                          </span>
                        </div>
                        {ex.bullets.length > 0 ? (
                          <ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-[#101114]/70 leading-relaxed list-disc pl-5 flex-1">
                            {ex.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        ) : null}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Full-width Education Row directly underneath */}
          {sortedEducation.length > 0 ? (
            <div
              className={`mt-4 grid grid-cols-1 gap-4 items-stretch ${
                sortedEducation.length > 1 ? 'md:grid-cols-2' : ''
              }`}
            >
              {sortedEducation.map((ed, idx) => {
                const isOddLast =
                  sortedEducation.length > 1 &&
                  sortedEducation.length % 2 === 1 &&
                  idx === sortedEducation.length - 1;
                return (
                  <Reveal
                    key={ed.id}
                    delay={idx * 0.06}
                    variant="pop"
                    className={`flex h-full flex-col rounded-2xl border border-[#0061ff]/20 bg-[#0061ff]/5 p-5 ${
                      isOddLast ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-base font-extrabold flex items-center gap-2 text-[#101114]">
                          <BookOpen className="h-4 w-4 text-[#0061ff] shrink-0" />
                          <span>{ed.institution}</span>
                        </h3>
                        <p className="text-xs font-semibold text-[#101114]/70 mt-0.5">
                          {ed.degree}
                          {ed.location ? ` · ${ed.location}` : ''}
                        </p>
                      </div>
                      <span className="rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-[#0061ff] shrink-0">
                        {ed.period}
                      </span>
                    </div>
                    {ed.details.length > 0 ? (
                      <ul className="mt-3 space-y-1.5 text-xs sm:text-sm text-[#101114]/70 leading-relaxed list-disc pl-5 flex-1">
                        {ed.details.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    ) : null}
                  </Reveal>
                );
              })}
            </div>
          ) : null}
        </section>

        {/* ================= 5 PENCAPAIAN ================= */}
        <section id="pencapaian" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionLabel num={sectionHeaders.pencapaian.num || '5'} tag={sectionHeaders.pencapaian.tag || 'Pencapaian & Sertifikasi'} />
            <a
              href="/sertifikasi"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('/sertifikasi');
              }}
              className="group inline-flex items-center gap-1.5 rounded-full border border-[#101114]/12 bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#0061ff] shadow-xs hover:border-[#0061ff]/40 hover:bg-[#0061ff]/5 transition"
            >
              <span>Lihat semua</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>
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
            <div className="mt-6 rounded-3xl border border-dashed border-[#101114]/15 bg-white p-10 text-center text-sm font-semibold text-[#101114]/55">
              {sectionHeaders.pencapaian_empty_text || 'Belum ada pencapaian yang dipublikasikan.'}
            </div>
          ) : (
            <Reveal className="mt-6" variant="up">
              <HorizontalCarousel
                itemCount={publishedAchievements.length}
                label="Pencapaian & Sertifikasi"
              >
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
                    <motion.div
                      key={ac.id}
                      initial={{ opacity: 0, y: 14 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={VIEWPORT_ONCE}
                      transition={{ duration: 0.4, delay: Math.min(idx, 3) * 0.06, ease: EASE_SMOOTH }}
                      className={CAROUSEL_SLIDE_CLASS}
                    >
                      <TiltSpotlightCard
                        immediate
                        spotlightColor="rgba(0,97,255,0.12)"
                        className="group w-full h-full rounded-3xl border border-[#101114]/10 bg-white p-5 sm:p-6 shadow-xs hover:border-[#0061ff]/35 transition-colors"
                      >
                        <div className="flex h-full flex-col gap-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <motion.div
                              whileHover={{ rotate: 12, scale: 1.12 }}
                              className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white"
                              style={{ background: color }}
                            >
                              {badge === 'Penghargaan Kompetisi' ? (
                                <Trophy className="h-5 w-5" />
                              ) : (
                                <Award className="h-5 w-5" />
                              )}
                            </motion.div>
                            <div className="flex flex-col items-end gap-1">
                              <span className="rounded-full bg-[#f3f3f5] px-2.5 py-0.5 text-[10px] font-extrabold text-[#101114]/75">
                                {badge}
                              </span>
                              <span className="text-xs font-bold text-[#101114]/45">{ac.year}</span>
                            </div>
                          </div>
                          <div className="flex flex-1 flex-col min-w-0">
                            <h3 className="text-base font-extrabold leading-snug">{ac.title}</h3>
                            <div className="text-xs font-semibold text-[#101114]/60 mt-1">{ac.issuer}</div>
                            <p className="mt-2 text-xs text-[#101114]/65 leading-relaxed line-clamp-3 flex-1">
                              {ac.description}
                            </p>
                            {srcUrl ? (
                              <a
                                href={srcUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-3 pt-2.5 border-t border-[#101114]/8 inline-flex items-center gap-1 text-xs font-bold text-[#0061ff] hover:underline"
                              >
                                {sectionHeaders.pencapaian_source_label || 'Lihat bukti / sumber'}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
                        </div>
                      </TiltSpotlightCard>
                    </motion.div>
                  );
                })}
              </HorizontalCarousel>
            </Reveal>
          )}
        </section>

        {/* ================= 6 TENTANG ================= */}
        <section ref={tentangRef} id="tentang" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left Column: Avatar + Facts + Status/Quick Links (balanced height + gentle parallax) */}
            <motion.div style={{ y: tentangCardY }} className="lg:col-span-5 h-full">
              <Reveal
                variant="left"
                className="group flex h-full flex-col justify-between gap-5 rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs hover:border-[#0061ff]/30 transition-colors"
              >
                <div>
                  <div className="flex items-center gap-4 pb-5 border-b border-[#101114]/8">
                    <motion.div
                      whileHover={{ scale: 1.06, rotate: -3 }}
                      className="h-16 w-16 shrink-0 overflow-hidden rounded-full bg-[#101114] text-white flex items-center justify-center text-2xl font-extrabold"
                    >
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt={bundle.profile.full_name}
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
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
                        initial={{ opacity: 0, x: -10 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={VIEWPORT_ONCE}
                        transition={{ duration: 0.35, delay: i * 0.04 }}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <span className="text-[#101114]/55">{k}</span>
                        <b className="text-right font-bold text-[#101114]">{v}</b>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {safeUrl(aboutCfg.photo_url) ? (
                  <div className="mt-auto overflow-hidden rounded-2xl border border-[#101114]/8 aspect-[16/10]">
                    <img
                      src={safeUrl(aboutCfg.photo_url)}
                      alt={`Foto pendukung ${bundle.profile.full_name}`}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex flex-1 flex-col justify-between gap-4 pt-4 border-t border-[#101114]/8">
                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        { route: '/proyek' as const, label: 'Proyek', value: portfolioStats.projects },
                        { route: '/sertifikasi' as const, label: 'Sertifikasi', value: portfolioStats.achievements },
                        { route: '/pengalaman' as const, label: 'Pengalaman', value: portfolioStats.experiences },
                        { route: '/tools' as const, label: 'Tools', value: portfolioStats.tools },
                      ].map((stat, sIdx) => (
                        <motion.a
                          key={stat.route}
                          href={stat.route}
                          initial={{ opacity: 0, y: 10 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          viewport={VIEWPORT_ONCE}
                          transition={{ duration: 0.35, delay: sIdx * 0.05, ease: EASE_SMOOTH }}
                          whileHover={{ y: -2 }}
                          onClick={(e) => {
                            e.preventDefault();
                            navigateTo(stat.route);
                          }}
                          className="group/stat rounded-2xl border border-[#101114]/8 bg-[#fbfbfc] p-3.5 transition-colors hover:border-[#0061ff]/40 hover:bg-[#0061ff]/[0.03]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-2xl font-black tracking-tight text-[#101114] tabular-nums group-hover/stat:text-[#0061ff] transition-colors">
                              {stat.value}
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#101114]/35 transition-transform group-hover/stat:translate-x-0.5 group-hover/stat:text-[#0061ff]" />
                          </div>
                          <span className="mt-0.5 block text-[11px] font-bold text-[#101114]/60">
                            {stat.label}
                          </span>
                        </motion.a>
                      ))}
                    </div>

                    <div className="mt-auto space-y-2.5 pt-2">
                      <motion.div
                        animate={{ y: [0, -3, 0] }}
                        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="inline-flex items-center gap-2 rounded-full bg-[#e8f8ef] px-3 py-1.5 text-[11px] font-extrabold text-[#0b6e37]"
                      >
                        <span className="status-dot-pulse h-2 w-2 rounded-full bg-[#0fbf5f]" />
                        <span>Terbuka untuk proyek, kolaborasi &amp; magang</span>
                      </motion.div>
                    </div>
                  </div>
                )}
              </Reveal>
            </motion.div>

            {/* Right Column: Narrative + CTA + Setup Strip (matching full height card) */}
            <div className="lg:col-span-7 flex h-full flex-col justify-between gap-5 rounded-3xl border border-[#101114]/10 bg-white p-6 sm:p-7 shadow-xs">
              <div className="space-y-4">
                <SectionLabel num={aboutCfg.header.num || '6'} tag={aboutCfg.header.tag || 'Tentang Aku'} />
                <Reveal blur variant="right">
                  <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.1]">
                    {aboutCfg.header.heading_prefix}{' '}
                    {aboutCfg.header.heading_highlight ? (
                      <span className="text-[#0061ff]">{aboutCfg.header.heading_highlight}</span>
                    ) : null}
                  </h2>
                </Reveal>
                <Reveal delay={0.06} variant="up" className="space-y-3">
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
                <Reveal delay={0.1} variant="pop" className="flex flex-wrap gap-3 pt-1">
                  <MagneticWrap>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setCvModalOpen(true)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#0061ff] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-110 transition cursor-pointer"
                    >
                      <Download className="h-4 w-4" />
                      {sanitizePublicCvLabel(aboutCfg.cv_button_label, 'Preview & Unduh CV')}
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
              </div>

              {/* Setup Strip pinned cleanly to bottom */}
              {aboutCfg.setup_strip.length > 0 ? (
                <div
                  className={`mt-auto pt-4 border-t border-[#101114]/8 grid grid-cols-1 gap-3 ${
                    aboutCfg.setup_strip.length === 1
                      ? ''
                      : aboutCfg.setup_strip.length === 2 || aboutCfg.setup_strip.length === 4
                        ? 'sm:grid-cols-2'
                        : 'sm:grid-cols-3'
                  }`}
                >
                  {aboutCfg.setup_strip.map((st, i) => (
                    <Reveal
                      key={`${st.title}-${i}`}
                      delay={0.08 + i * 0.06}
                      variant={CYCLE_VARIANTS[i % CYCLE_VARIANTS.length]}
                      className="rounded-2xl border border-[#101114]/8 bg-[#fbfbfc] p-4 hover:border-[#0061ff]/35 transition-colors"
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

          {/* Principles with 3D Tilt (orphan-safe grid) */}
          {aboutCfg.principles.length > 0 ? (
            <div
              className={`mt-6 grid grid-cols-1 gap-4 items-stretch ${
                aboutCfg.principles.length === 1
                  ? ''
                  : aboutCfg.principles.length === 2 || aboutCfg.principles.length === 4
                    ? 'md:grid-cols-2'
                    : 'md:grid-cols-3'
              }`}
            >
              {aboutCfg.principles.map((pr, idx) => (
                <TiltSpotlightCard
                  key={`${pr.title}-${idx}`}
                  delay={idx * 0.08}
                  variant={CYCLE_VARIANTS[idx % CYCLE_VARIANTS.length]}
                  spotlightColor="rgba(0,97,255,0.12)"
                  className="rounded-3xl border border-[#101114]/10 bg-white p-6 shadow-xs h-full"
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
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white"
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

        {/* ================= 7 FAQ (Full-width container + 2-col grid) ================= */}
        <section id="faq" className="mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-14 lg:pt-16 scroll-mt-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-end">
            <div className="lg:col-span-7">
              <SectionLabel num={faqCfg.header.num || '7'} tag={faqCfg.header.tag || 'FAQ'} />
              <Reveal blur variant="left">
                <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold tracking-tight">
                  {faqCfg.header.heading_prefix}{' '}
                  {faqCfg.header.heading_highlight ? (
                    <span className="text-[#0061ff]">{faqCfg.header.heading_highlight}</span>
                  ) : null}
                </h2>
              </Reveal>
            </div>
            {faqCfg.header.description ? (
              <Reveal className="lg:col-span-5" delay={0.08} variant="right">
                <p className="text-sm sm:text-base text-[#101114]/65 leading-relaxed">
                  {faqCfg.header.description}
                </p>
              </Reveal>
            ) : null}
          </div>

          {activeFaqItems.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
              {activeFaqItems.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                const isOddLast =
                  activeFaqItems.length > 1 &&
                  activeFaqItems.length % 2 === 1 &&
                  idx === activeFaqItems.length - 1;
                return (
                  <Reveal
                    key={`${item.q}-${idx}`}
                    delay={idx * 0.04}
                    variant="up"
                    className={`rounded-2xl border bg-white overflow-hidden transition-colors ${
                      isOpen ? 'border-[#0061ff]/35 shadow-xs' : 'border-[#101114]/10 hover:border-[#101114]/25'
                    } ${isOddLast ? 'lg:col-span-2' : ''}`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      className="group w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-bold text-sm sm:text-[15px] cursor-pointer hover:bg-[#fbfbfc] transition"
                    >
                      <span className="transition-transform duration-200 group-hover:translate-x-1">
                        {item.q}
                      </span>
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
        <Reveal variant="up" className="mx-auto max-w-6xl px-5 sm:px-6 py-10 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <a href="#atas" className="group flex items-center gap-2.5">
              <span
                style={{ background: brandBgColor }}
                className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-sm font-extrabold text-white transition-transform group-hover:scale-105 group-hover:-rotate-6"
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
                  className="hover:text-[#101114] hover:-translate-y-0.5 transition-all"
                >
                  {l.label}
                </a>
              ))}
              {footerCfg.show_admin_link !== false ? (
                <button
                  type="button"
                  onClick={() => navigateTo('/admin')}
                  className="text-[#0061ff] hover:underline hover:-translate-y-0.5 transition-all cursor-pointer"
                >
                  {footerCfg.admin_link_label || 'Admin'}
                </button>
              ) : null}
              {footerCfg.show_back_to_top ? (
                <a
                  href="#atas"
                  className="inline-flex items-center gap-1 rounded-full border border-[#101114]/15 px-3 py-1 text-[11px] font-bold text-[#101114]/80 hover:bg-[#f3f3f5] hover:-translate-y-0.5 transition-all"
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
                    className="inline-flex items-center gap-1.5 font-bold text-[#101114]/75 hover:text-[#0061ff] hover:-translate-y-0.5 transition-all"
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
        </Reveal>
      </footer>

      <BackToTopButton />

      {/* ================= PROJECT DETAIL MODAL ================= */}
      <ProjectDetailModal
        project={selectedProject}
        onClose={() => setSelectedProject(null)}
        onOpenCv={() => setCvModalOpen(true)}
      />

      {/* ================= FORMAL CV MODAL ================= */}
      <AnimatePresence>
        {cvModalOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCvModalOpen(false)}
            className="cv-print-backdrop fixed inset-0 z-50 flex flex-col bg-black/70 backdrop-blur-xs overflow-y-auto p-3 sm:p-6"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Preview CV"
              initial={{ opacity: 0, y: 24, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={{ duration: 0.25, ease: EASE_SMOOTH }}
              onClick={(e) => e.stopPropagation()}
              className="cv-print-dialog mx-auto w-full max-w-[230mm] rounded-3xl bg-[#eceef2] p-3 sm:p-6 shadow-2xl"
            >
              <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 border border-[#101114]/10">
                <div>
                  <b className="block text-sm font-extrabold">
                    {sanitizePublicCvLabel(footerCfg.cv_modal_title, 'CV')}
                  </b>
                  <span className="text-[11px] text-[#101114]/55">
                    {sanitizePublicCvLabel(
                      footerCfg.cv_modal_subtitle,
                      '1 halaman ringkas · Sinkron langsung dengan data Supabase & tab CV /admin'
                    )}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={triggerPrintFormalCv}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0061ff] px-4 py-2 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Unduh / Cetak PDF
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

              {cvOverflowPx > 2 ? (
                <div
                  role="alert"
                  className="no-print mb-3 rounded-2xl border border-[#d97706]/30 bg-[#fffbeb] px-4 py-2.5 text-xs font-medium text-[#92400e]"
                >
                  Isi CV cukup padat (±{Math.max(1, Math.round(cvOverflowPx / 3.78))} mm melewati
                  batas aman cetak). Saat klik <b>Unduh / Cetak PDF</b>, skala cetak otomatis
                  disesuaikan ringan agar semua isi dan footer tetap utuh 1 halaman.
                </div>
              ) : null}

              <CvScaleFrame>
                <FormalCvSheet
                  bundle={bundle}
                  sheetId="cv-print-sheet"
                  onOverflowChange={setCvOverflowPx}
                />
              </CvScaleFrame>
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
