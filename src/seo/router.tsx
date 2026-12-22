import { useEffect, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { SITE, matchRoute, type Route } from './routes';

export function navigate(path: string) {
  if (path !== window.location.pathname) {
    window.history.pushState(null, '', path);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }
}

const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb);
  return () => window.removeEventListener('popstate', cb);
};

export function useRoute(): Route {
  const route = matchRoute(useSyncExternalStore(subscribe, () => window.location.pathname));
  useEffect(() => {
    const set = (selector: string, attr: string, value: string) =>
      document.querySelector(selector)?.setAttribute(attr, value);
    const url = SITE + route.path;
    document.title = route.title;
    set('meta[name="description"]', 'content', route.description);
    set('meta[name="robots"]', 'content', route.noindex ? 'noindex, follow' : 'index, follow');
    set('link[rel="canonical"]', 'href', url);
    set('meta[property="og:title"]', 'content', route.title);
    set('meta[property="og:description"]', 'content', route.description);
    set('meta[property="og:url"]', 'content', url);
    set('meta[name="twitter:description"]', 'content', route.description);
  }, [route]);
  return route;
}

/** A real <a href> (crawlable, opens in new tab) that navigates without reloading. */
export function Link({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  const onClick = (e: MouseEvent) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
    window.scrollTo({ top: 0 });
  };
  return <a href={to} onClick={onClick} className={className}>{children}</a>;
}
