export type AppRoute =
  | '/'
  | '/login'
  | '/admin'
  | '/proyek'
  | '/sertifikasi'
  | '/pengalaman'
  | '/tools';

function matchRoute(raw: string): AppRoute | null {
  const clean = raw.replace(/\/+$/, '') || '/';
  if (clean === '/admin' || clean.startsWith('/admin/')) return '/admin';
  if (clean === '/login' || clean.startsWith('/login/')) return '/login';
  if (clean === '/proyek' || clean.startsWith('/proyek/')) return '/proyek';
  if (clean === '/sertifikasi' || clean.startsWith('/sertifikasi/')) return '/sertifikasi';
  if (clean === '/pengalaman' || clean.startsWith('/pengalaman/')) return '/pengalaman';
  if (clean === '/tools' || clean.startsWith('/tools/')) return '/tools';
  return null;
}

/** Baca rute aktif dari pathname (prioritas) atau hash fallback (#/proyek, #/admin, dst.) */
export function getCurrentRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#/, '');
  const hashMatch = matchRoute(hash);
  if (hashMatch) return hashMatch;

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return matchRoute(path) || '/';
}

/** Navigasi SPA tanpa reload penuh — kompatibel di preview maupun build produksi */
export function navigateTo(route: AppRoute, options?: { hash?: string }): void {
  const hashSuffix = options?.hash
    ? options.hash.startsWith('#')
      ? options.hash
      : `#${options.hash}`
    : '';
  const target = `${route === '/' ? '/' : route}${hashSuffix}`;

  const currentFull = `${window.location.pathname}${window.location.hash}`;
  if (currentFull !== target) {
    try {
      window.history.pushState({}, '', target);
    } catch {
      window.location.hash = target === '/' ? '' : target;
    }
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
  if (!hashSuffix) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}
