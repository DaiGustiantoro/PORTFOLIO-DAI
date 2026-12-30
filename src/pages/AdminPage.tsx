import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Database,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  User,
} from 'lucide-react';
import { DEFAULT_PORTFOLIO } from '../lib/defaultData';
import {
  fetchAdminPortfolio,
  seedInitialDataToSupabase,
} from '../lib/portfolioService';
import { navigateTo } from '../lib/router';
import { useSiteContent } from '../lib/SiteContentContext';
import { supabase } from '../lib/supabase';
import type { PortfolioBundle } from '../lib/types';
import { AchievementsTab } from '../components/admin/AchievementsTab';
import { btnSoft, type ToastMessage } from '../components/admin/AdminUi';
import { CareerTab } from '../components/admin/CareerTab';
import { CvSettingsTab } from '../components/admin/CvSettingsTab';
import { ProfileTab } from '../components/admin/ProfileTab';
import { ProjectsTab } from '../components/admin/ProjectsTab';
import { SiteContentTab } from '../components/admin/siteContent/SiteContentTab';

type AdminTab = 'profil' | 'cv' | 'karya' | 'karir' | 'pencapaian' | 'konten';

export function AdminPage() {
  const [authReady, setAuthReady] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [tab, setTab] = useState<AdminTab>('profil');
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [showSeedPanel, setShowSeedPanel] = useState(false);
  const [seedArmed, setSeedArmed] = useState(false);
  const [bundle, setBundle] = useState<PortfolioBundle>({
    ...DEFAULT_PORTFOLIO,
    projects: [],
    experiences: [],
    education: [],
    achievements: [],
    skills_grouped: [],
    social_links: [],
  });
  const [loadErrors, setLoadErrors] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const {
    content: siteContent,
    source: siteContentSource,
    refreshSiteContent,
    setContentKey,
  } = useSiteContent();

  const notify = useCallback((kind: 'success' | 'error' | 'info', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [res] = await Promise.all([fetchAdminPortfolio(), refreshSiteContent()]);
      setBundle(res.data);
      setLoadErrors(res.errors);
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal memuat data Supabase.');
    } finally {
      setLoading(false);
    }
  }, [notify, refreshSiteContent]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      if (!data.session) {
        navigateTo('/login');
        return;
      }
      setUserEmail(data.session.user.email || '');
      setAuthReady(true);
      void loadData();
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigateTo('/login');
      } else {
        setUserEmail(session.user.email || '');
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadData]);

  async function handleSeed() {
    setSeeding(true);
    try {
      const result = await seedInitialDataToSupabase();
      const summary = Object.entries(result.synced)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      if (result.errors.length > 0) {
        notify(
          'error',
          `Sebagian gagal (${result.errors.join(' | ')}). Berhasil: ${summary || '-'}`
        );
      } else {
        notify('success', `Data awal berhasil disinkronkan (upsert aman): ${summary}.`);
      }
      await loadData();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Gagal melakukan seed data.');
    } finally {
      setSeeding(false);
      setSeedArmed(false);
      setShowSeedPanel(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    navigateTo('/login');
  }

  if (!authReady) {
    return (
      <div
        className="min-h-screen grid place-items-center bg-[#fbfbfc] text-[#101114]/65 text-sm font-semibold"
        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
      >
        Memverifikasi akses admin...
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'profil', label: 'Profil', icon: <User className="h-4 w-4" /> },
    { id: 'cv', label: 'CV Formal', icon: <FileText className="h-4 w-4" /> },
    {
      id: 'karya',
      label: 'Karya',
      icon: <FolderKanban className="h-4 w-4" />,
      count: bundle.projects.length,
    },
    {
      id: 'karir',
      label: 'Pengalaman, Pendidikan & Keahlian',
      icon: <Briefcase className="h-4 w-4" />,
      count: bundle.experiences.length + bundle.education.length + bundle.skills_grouped.length,
    },
    {
      id: 'pencapaian',
      label: 'Pencapaian',
      icon: <Award className="h-4 w-4" />,
      count: bundle.achievements.length,
    },
    {
      id: 'konten',
      label: 'Konten Web',
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
  ];

  return (
    <div
      className="min-h-screen bg-[#fbfbfc] text-[#101114]"
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
    >
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[#101114]/8 bg-white/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#101114] text-base font-extrabold text-white">
              D<span className="text-[#c6f135]">.</span>
            </span>
            <div className="min-w-0">
              <div className="font-extrabold text-base tracking-tight truncate">
                Dashboard Admin Portofolio
              </div>
              <div className="text-xs font-medium text-[#101114]/55 truncate">{userEmail}</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className={btnSoft}
              title="Muat ulang data dari Supabase"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button type="button" onClick={() => navigateTo('/')} className={btnSoft}>
              <ExternalLink className="h-4 w-4" />
              <span className="hidden sm:inline">Lihat Web</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-4 py-2 text-xs sm:text-sm font-bold text-white transition hover:bg-[#23252c] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 py-7 space-y-6">
        {loadErrors.length > 0 ? (
          <div className="no-print rounded-2xl border border-[#b45309]/25 bg-[#fff4e5] px-4 py-3 text-xs font-medium text-[#92400e]">
            <b className="block mb-1">Catatan koneksi / RLS Supabase:</b>
            {loadErrors.join(' · ')}
          </div>
        ) : null}

        {/* Navigation Tabs */}
        <nav
          aria-label="Menu Admin"
          className="no-print flex flex-wrap gap-2 rounded-2xl border border-[#101114]/10 bg-white p-2 shadow-xs"
        >
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
                  active ? 'text-white' : 'text-[#101114]/70 hover:text-[#101114]'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="adminTabActivePill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[#101114] shadow-xs"
                  />
                ) : null}
                <span className="relative z-10 inline-flex items-center gap-2">
                  {t.icon}
                  <span>{t.label}</span>
                  {typeof t.count === 'number' ? (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#f3f3f5] text-[#101114]/65'
                      }`}
                    >
                      {t.count}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </nav>

        {loading ? (
          <div className="rounded-3xl border border-[#101114]/10 bg-white p-12 text-center text-sm font-semibold text-[#101114]/55">
            Memuat data dari Supabase...
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              {tab === 'profil' ? (
                <ProfileTab
                  profile={bundle.profile}
                  socialLinks={bundle.social_links}
                  onProfileSaved={(p) => setBundle((prev) => ({ ...prev, profile: p }))}
                  onSocialChanged={(s) => setBundle((prev) => ({ ...prev, social_links: s }))}
                  notify={notify}
                />
              ) : null}
              {tab === 'cv' ? (
                <CvSettingsTab
                  bundle={bundle}
                  onSettingsSaved={(cvSettings) =>
                    setBundle((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, cv_settings: cvSettings },
                    }))
                  }
                  notify={notify}
                />
              ) : null}
              {tab === 'karya' ? (
                <ProjectsTab
                  projects={bundle.projects}
                  onProjectsChanged={(pr) => setBundle((prev) => ({ ...prev, projects: pr }))}
                  notify={notify}
                />
              ) : null}
              {tab === 'karir' ? (
                <CareerTab
                  experiences={bundle.experiences}
                  education={bundle.education}
                  skills={bundle.skills_grouped}
                  onExperiencesChanged={(ex) => setBundle((prev) => ({ ...prev, experiences: ex }))}
                  onEducationChanged={(ed) => setBundle((prev) => ({ ...prev, education: ed }))}
                  onSkillsChanged={(sk) => setBundle((prev) => ({ ...prev, skills_grouped: sk }))}
                  notify={notify}
                />
              ) : null}
              {tab === 'pencapaian' ? (
                <AchievementsTab
                  achievements={bundle.achievements}
                  onAchievementsChanged={(ac) => setBundle((prev) => ({ ...prev, achievements: ac }))}
                  notify={notify}
                />
              ) : null}
              {tab === 'konten' ? (
                <SiteContentTab
                  siteContent={siteContent}
                  source={siteContentSource}
                  profileFullName={bundle.profile.full_name}
                  profileNickname={bundle.profile.nickname}
                  profileUniversity={bundle.profile.university}
                  profileEmail={bundle.profile.email}
                  profileWhatsapp={bundle.profile.whatsapp}
                  profileLocation={bundle.profile.location}
                  profileMajor={bundle.profile.major}
                  socialLinks={bundle.social_links}
                  onContentSaved={setContentKey}
                  notify={notify}
                />
              ) : null}
            </motion.div>
          </AnimatePresence>
        )}

        {/* Guarded Seed Utility (collapsed by default to prevent accidental clicks) */}
        <details
          open={showSeedPanel}
          onToggle={(e) => {
            const isOpen = (e.currentTarget as HTMLDetailsElement).open;
            setShowSeedPanel(isOpen);
            if (!isOpen) setSeedArmed(false);
          }}
          className="no-print rounded-2xl border border-[#101114]/10 bg-white/70 px-4 py-3 text-xs text-[#101114]/65"
        >
          <summary className="cursor-pointer font-bold select-none text-[#101114]/55 hover:text-[#101114]">
            Pemeliharaan Data (Lanjutan)
          </summary>
          <div className="mt-3 space-y-2.5 border-t border-[#101114]/8 pt-3">
            <p className="text-xs leading-relaxed text-[#92400e]">
              <b>Peringatan:</b> Fitur <i>seed</i> data awal hanya digunakan saat database Supabase benar-benar masih kosong. Menjalankannya dapat menimpa baris yang memakai ID default.
            </p>
            {!seedArmed ? (
              <button
                type="button"
                onClick={() => setSeedArmed(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[#b45309]/30 bg-[#fff4e5] px-4 py-2 text-xs font-bold text-[#92400e] hover:brightness-95 cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" />
                Buka Opsi Seed Data Awal
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeed}
                  className="inline-flex items-center gap-2 rounded-full bg-[#b45309] px-4 py-2 text-xs font-extrabold text-white hover:brightness-95 disabled:opacity-60 cursor-pointer"
                >
                  <Database className="h-3.5 w-3.5" />
                  {seeding ? 'Mengisi Data...' : 'Ya, Konfirmasi Isi Data Awal ke Supabase'}
                </button>
                <button
                  type="button"
                  disabled={seeding}
                  onClick={() => setSeedArmed(false)}
                  className="inline-flex items-center gap-2 rounded-full border border-[#101114]/15 bg-white px-3.5 py-2 text-xs font-bold text-[#101114]/70 hover:bg-[#f3f3f5] cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </details>
      </main>

      {/* Toast Stack */}
      <div className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              role="status"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              transition={{ duration: 0.22 }}
              className={`rounded-2xl px-4 py-3 text-sm font-semibold shadow-lg border ${
                t.kind === 'success'
                  ? 'bg-[#101114] text-white border-[#101114]'
                  : t.kind === 'error'
                    ? 'bg-[#b71c1c] text-white border-[#8e0000]'
                    : 'bg-white text-[#101114] border-[#101114]/15'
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
