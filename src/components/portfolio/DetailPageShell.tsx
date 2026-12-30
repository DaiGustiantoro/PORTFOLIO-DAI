import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import {
  formatFooterCopyright,
  sanitizeSocialHref,
} from '../../lib/contactBriefHelpers';
import { renderPresetIcon } from '../../lib/iconRegistry';
import { navigateTo, type AppRoute } from '../../lib/router';
import { useSiteContent } from '../../lib/SiteContentContext';
import { safeUrl } from '../../lib/supabase';
import type { PortfolioBundle } from '../../lib/types';
import { BackToTopButton, EASE_SMOOTH, Reveal, SectionLabel } from './MotionPrimitives';

interface DetailPageShellProps {
  bundle: PortfolioBundle;
  activeRoute: Exclude<AppRoute, '/' | '/login' | '/admin'>;
  sectionNum: string;
  sectionTag: string;
  titlePrefix: string;
  titleHighlight: string;
  description: string;
  countBadge?: string;
  loading?: boolean;
  children: React.ReactNode;
}

const DETAIL_NAV_ITEMS: { route: AppRoute; label: string }[] = [
  { route: '/', label: 'Beranda' },
  { route: '/proyek', label: 'Proyek' },
  { route: '/sertifikasi', label: 'Sertifikasi' },
  { route: '/pengalaman', label: 'Pengalaman' },
  { route: '/tools', label: 'Tools' },
];

export function DetailPageShell({
  bundle,
  activeRoute,
  sectionNum,
  sectionTag,
  titlePrefix,
  titleHighlight,
  description,
  countBadge,
  loading = false,
  children,
}: DetailPageShellProps) {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  const { content: siteContent } = useSiteContent();
  const navCfg = siteContent.global_nav;
  const contactCfg = siteContent.contact_brief;
  const footerCfg = siteContent.footer;

  const [navScrolled, setNavScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const nick = bundle.profile.nickname || 'Dai';
  const initial = (nick || bundle.profile.full_name || 'D').slice(0, 1).toUpperCase();
  const brandInitial = (navCfg.brand_initial?.trim() || initial).slice(0, 2);
  const brandName = navCfg.brand_name_override?.trim() || bundle.profile.full_name;
  const brandLogoUrl = safeUrl(navCfg.logo_image_url);
  const brandBgColor = navCfg.brand_bg_color?.trim() || '#101114';
  const brandDotColor = navCfg.brand_dot_color?.trim() || '#c6f135';

  const footerBrandName =
    footerCfg.follow_global_brand !== false
      ? brandName
      : footerCfg.brand_name_override?.trim() || brandName;
  const footerLogoUrl =
    footerCfg.follow_global_brand !== false
      ? brandLogoUrl
      : safeUrl(footerCfg.logo_image_url) || brandLogoUrl;

  const footerSocialLinks = useMemo(() => {
    if (footerCfg.social_links_follow_contact === false) {
      return (footerCfg.social_links || [])
        .filter((s) => s.enabled !== false)
        .map((s) => ({
          id: s.id,
          platform: s.platform,
          href: sanitizeSocialHref(s.url),
          handle: s.handle || '',
          iconKey: s.icon_key,
          imageUrl: safeUrl(s.image_url),
        }))
        .filter((s) => Boolean(s.href && s.platform.trim()));
    }
    if (contactCfg.use_custom_social_links && (contactCfg.social_links || []).length > 0) {
      return contactCfg.social_links
        .filter((s) => s.enabled !== false)
        .map((s) => ({
          id: s.id,
          platform: s.platform,
          href: sanitizeSocialHref(s.url),
          handle: s.handle || '',
          iconKey: s.icon_key,
          imageUrl: safeUrl(s.image_url),
        }))
        .filter((s) => Boolean(s.href && s.platform.trim()));
    }
    return [...bundle.social_links]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => ({
        id: s.id,
        platform: s.platform,
        href: sanitizeSocialHref(s.url),
        handle: '',
        iconKey: undefined as string | undefined,
        imageUrl: '',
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
    [
      footerCfg.copyright_template,
      bundle.profile.full_name,
      bundle.profile.major,
      bundle.profile.university,
    ]
  );

  const goContact = () => {
    setDrawerOpen(false);
    navigateTo('/', { hash: '#kontak' });
  };

  return (
    <div className="min-h-screen bg-[#fbfbfc] text-[#101114] relative overflow-x-clip flex flex-col">
      {/* Scroll progress bar */}
      <motion.div
        style={{ scaleX: smoothProgress }}
        className="no-print fixed top-0 inset-x-0 z-50 h-[3px] origin-left bg-gradient-to-r from-[#0061ff] via-[#6c5cff] to-[#c6f135]"
      />

      {/* Shared Pill Navbar */}
      <motion.header
        initial={{ y: -48, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        className="no-print fixed top-3 inset-x-0 z-40 px-4"
      >
        <div
          className={`mx-auto max-w-6xl flex items-center justify-between gap-3 rounded-full border px-3.5 sm:px-5 py-2.5 transition-all duration-300 ${
            navScrolled
              ? 'border-[#101114]/12 bg-white/92 shadow-[0_14px_38px_rgba(16,17,20,0.09)] backdrop-blur-xl'
              : 'border-[#101114]/8 bg-white/80 backdrop-blur-md'
          }`}
        >
          <button
            type="button"
            onClick={() => navigateTo('/')}
            className="group flex items-center gap-2.5 shrink-0 cursor-pointer"
          >
            <motion.span
              whileHover={{ rotate: -10, scale: 1.06 }}
              whileTap={{ scale: 0.94 }}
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
          </button>

          <nav aria-label="Navigasi halaman detail" className="hidden lg:flex items-center gap-1">
            {DETAIL_NAV_ITEMS.map((item) => {
              const isActive = item.route === activeRoute;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => navigateTo(item.route)}
                  className={`relative rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    isActive
                      ? 'text-white'
                      : 'text-[#101114]/70 hover:bg-[#f3f3f5] hover:text-[#101114]'
                  }`}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="detailActiveNavPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#101114]"
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.94 }}
              onClick={goContact}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0061ff] px-3.5 sm:px-4 py-2 text-xs font-bold text-white hover:brightness-110 transition cursor-pointer"
            >
              <span>Hubungi Aku</span>
            </motion.button>
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              aria-label="Buka menu navigasi"
              className="lg:hidden grid h-9 w-9 place-items-center rounded-full border border-[#101114]/12 bg-white text-[#101114] cursor-pointer"
            >
              {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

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
                {DETAIL_NAV_ITEMS.map((item) => {
                  const isActive = item.route === activeRoute;
                  return (
                    <button
                      key={`m-${item.route}`}
                      type="button"
                      onClick={() => {
                        setDrawerOpen(false);
                        navigateTo(item.route);
                      }}
                      className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-bold transition cursor-pointer ${
                        isActive
                          ? 'bg-[#101114] text-white'
                          : 'text-[#101114]/80 hover:bg-[#f3f3f5]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={goContact}
                className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0061ff] px-4 py-2.5 text-sm font-bold text-white hover:brightness-110 transition cursor-pointer"
              >
                <span>Hubungi Aku</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </motion.header>

      {/* Main Content */}
      <main className="flex-1 pt-24 sm:pt-28 pb-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-6">
          {/* Compact Top Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#101114]/12 bg-white px-3.5 py-1.5 text-xs font-bold text-[#101114]/80 hover:border-[#0061ff]/40 hover:text-[#0061ff] transition cursor-pointer shadow-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </button>

            {countBadge ? (
              loading ? (
                <span className="inline-block h-7 w-28 animate-pulse rounded-full bg-[#101114]/10" />
              ) : (
                <span className="inline-flex items-center rounded-full bg-[#0061ff]/10 px-3.5 py-1 text-xs font-extrabold text-[#0061ff] tabular-nums">
                  {countBadge}
                </span>
              )
            ) : null}
          </div>

          <div className="mt-6">
            <SectionLabel num={sectionNum} tag={sectionTag} />
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.05, ease: EASE_SMOOTH }}
              className="mt-3 text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.08] max-w-4xl"
            >
              {titlePrefix}{' '}
              <span className="text-[#0061ff]">{titleHighlight}</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.12, ease: EASE_SMOOTH }}
              className="mt-3 text-sm sm:text-base text-[#101114]/65 leading-relaxed max-w-2xl"
            >
              {description}
            </motion.p>
          </div>

          {/* Page Body */}
          <div className="mt-8">{children}</div>
        </div>
      </main>

      {/* Shared Footer */}
      <footer className="no-print border-t border-[#101114]/8 bg-white">
        <Reveal variant="up" className="mx-auto max-w-6xl px-5 sm:px-6 py-10 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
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
              <span className="flex flex-col text-left">
                <span className="font-extrabold text-sm">{footerBrandName}</span>
                {footerCfg.tagline?.trim() ? (
                  <span className="text-[11px] text-[#101114]/55">{footerCfg.tagline}</span>
                ) : null}
              </span>
            </button>

            <nav className="flex flex-wrap items-center gap-4 text-xs font-bold text-[#101114]/70">
              {DETAIL_NAV_ITEMS.map((item) => (
                <button
                  key={`f-${item.route}`}
                  type="button"
                  onClick={() => navigateTo(item.route)}
                  className={`cursor-pointer transition ${
                    item.route === activeRoute ? 'text-[#0061ff]' : 'hover:text-[#101114]'
                  }`}
                >
                  {item.label}
                </button>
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
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1 rounded-full border border-[#101114]/15 px-3 py-1 text-[11px] font-bold text-[#101114]/80 hover:bg-[#f3f3f5] transition cursor-pointer"
              >
                <ArrowUp className="h-3 w-3" />
                {footerCfg.back_to_top_label || 'Kembali ke atas'}
              </button>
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
    </div>
  );
}
