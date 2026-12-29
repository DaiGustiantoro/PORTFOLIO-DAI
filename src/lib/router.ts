export type AppRoute = '/' | '/login' | '/admin';

/** Baca rute aktif dari pathname (prioritas) atau hash fallback (#/login, #/admin) */
export function getCurrentRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (hash === '/admin' || hash.startsWith('/admin/')) return '/admin';
  if (hash === '/login' || hash.startsWith('/login/')) return '/login';

  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/admin' || path.startsWith('/admin/')) return '/admin';
  if (path === '/login' || path.startsWith('/login/')) return '/login';
  return '/';
}

/** Navigasi SPA tanpa reload penuh — kompatibel di preview maupun build produksi */
export function navigateTo(route: AppRoute): void {
  const target = route === '/' ? '/' : route;
  if (window.location.pathname !== target || window.location.hash) {
    try {
      window.history.pushState({}, '', target);
    } catch {
      window.location.hash = target === '/' ? '' : target;
    }
  }
  window.dispatchEvent(new PopStateEvent('popstate'));
}
