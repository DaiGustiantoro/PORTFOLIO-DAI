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
import { LoginPage } from './pages/LoginPage';
import { PortfolioPage } from './pages/PortfolioPage';

function AppRoutes() {
  const [route, setRoute] = useState<AppRoute>(() => getCurrentRoute());
  const [bundle, setBundle] = useState<PortfolioBundle>(DEFAULT_PORTFOLIO);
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

  // Muat data publik & site_content dari Supabase saat aplikasi dibuka maupun kembali ke "/"
  useEffect(() => {
    if (route !== '/') return;
    let active = true;
    fetchPublicPortfolio()
      .then((res) => {
        if (active) setBundle(res.data);
      })
      .catch(() => {
        if (active) setBundle(DEFAULT_PORTFOLIO);
      });
    void refreshSiteContent();
    return () => {
      active = false;
    };
  }, [route, refreshSiteContent]);

  return (
    <AnimatePresence mode="wait">
      {route === '/login' ? (
        <motion.div
          key="route-login"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <LoginPage />
        </motion.div>
      ) : route === '/admin' ? (
        <motion.div
          key="route-admin"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <AdminPage />
        </motion.div>
      ) : (
        <motion.div
          key="route-home"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        >
          <PortfolioPage bundle={bundle} />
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
