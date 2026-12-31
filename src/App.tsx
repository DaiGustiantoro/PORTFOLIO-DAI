/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { DEFAULT_PORTFOLIO } from './lib/defaultData';
import { fetchPublicPortfolio } from './lib/portfolioService';
import { getCurrentRoute, type AppRoute } from './lib/router';
import { SiteContentProvider, useSiteContent } from './lib/SiteContentContext';
import type { PortfolioBundle } from './lib/types';
import { AdminPage } from './pages/AdminPage';
import { AchievementsDetailPage } from './pages/detail/AchievementsDetailPage';
import { ExperienceDetailPage } from './pages/detail/ExperienceDetailPage';
import { ProjectsDetailPage } from './pages/detail/ProjectsDetailPage';
import { ToolsDetailPage } from './pages/detail/ToolsDetailPage';
import { LoginPage } from './pages/LoginPage';
import { PortfolioPage } from './pages/PortfolioPage';

const PUBLIC_ROUTES = new Set<AppRoute>(['/', '/proyek', '/sertifikasi', '/pengalaman', '/tools']);

function AppRoutes() {
  const [route, setRoute] = useState<AppRoute>(() => getCurrentRoute());
  const [bundle, setBundle] = useState<PortfolioBundle>(DEFAULT_PORTFOLIO);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const { refreshSiteContent } = useSiteContent();

  useEffect(() => {
    const onPop = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, []);

  // Cegah /admin dan /login terindeks mesin pencari; kembalikan ke index, follow di rute publik
  useEffect(() => {
    const robotsValue =
      route === '/admin' || route === '/login' ? 'noindex, nofollow' : 'index, follow';
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', robotsValue);
  }, [route]);

  // Scroll ke atas setiap berpindah halaman, atau ke elemen target jika ada hash (misal /#kontak)
  useEffect(() => {
    if (window.location.hash && window.location.hash.length > 1 && !window.location.hash.startsWith('#/')) {
      const targetId = window.location.hash.slice(1);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 180);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [route]);

  // Muat data publik & site_content dari Supabase saat membuka beranda maupun halaman detail
  useEffect(() => {
    if (!PUBLIC_ROUTES.has(route)) return;
    let active = true;
    if (!hasLoaded) {
      setIsLoading(true);
    }
    fetchPublicPortfolio()
      .then((res) => {
        if (active) setBundle(res.data);
      })
      .catch(() => {
        if (active && !hasLoaded) setBundle(DEFAULT_PORTFOLIO);
      })
      .finally(() => {
        if (active) {
          setHasLoaded(true);
          setIsLoading(false);
        }
      });
    void refreshSiteContent();
    return () => {
      active = false;
    };
  }, [route, hasLoaded, refreshSiteContent]);

  return (
    <AnimatePresence mode="wait">
      {route === '/login' ? (
        <motion.div
          key="route-login"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <LoginPage />
        </motion.div>
      ) : route === '/admin' ? (
        <motion.div
          key="route-admin"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
        >
          <AdminPage />
        </motion.div>
      ) : route === '/proyek' ? (
        <motion.div
          key="route-proyek"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <ProjectsDetailPage bundle={bundle} loading={isLoading} />
        </motion.div>
      ) : route === '/sertifikasi' ? (
        <motion.div
          key="route-sertifikasi"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <AchievementsDetailPage bundle={bundle} loading={isLoading} />
        </motion.div>
      ) : route === '/pengalaman' ? (
        <motion.div
          key="route-pengalaman"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <ExperienceDetailPage bundle={bundle} loading={isLoading} />
        </motion.div>
      ) : route === '/tools' ? (
        <motion.div
          key="route-tools"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        >
          <ToolsDetailPage bundle={bundle} loading={isLoading} />
        </motion.div>
      ) : (
        <motion.div
          key="route-home"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        >
          <PortfolioPage bundle={bundle} loading={isLoading} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <SiteContentProvider>
        <AppRoutes />
      </SiteContentProvider>
    </MotionConfig>
  );
}
