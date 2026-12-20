export type CountryAppId = 'congo' | 'scolardc';

export const SWITCH_APP_EVENT = 'scola:switch-country-app';

export function detectActiveCountryApp(): CountryAppId {
  if (typeof window === 'undefined') return 'congo';

  const params = new URLSearchParams(window.location.search);
  const appParam = params.get('app')?.trim().toLowerCase();
  if (appParam === 'scolardc' || appParam === 'rdc') return 'scolardc';
  if (appParam === 'congo' || appParam === 'univpro' || appParam === 'scolapro') return 'congo';

  const hash = window.location.hash.toLowerCase();
  if (hash.includes('app=scolardc') || hash.startsWith('#scolardc') || hash.startsWith('#/scolardc')) {
    return 'scolardc';
  }
  if (hash.includes('app=congo') || hash.startsWith('#congo') || hash.startsWith('#/congo')) {
    return 'congo';
  }

  const pathname = window.location.pathname.toLowerCase();
  if (pathname.startsWith('/scolardc')) return 'scolardc';
  if (pathname.startsWith('/congo')) return 'congo';

  const href = window.location.href.toLowerCase();
  if (href.includes('?app=scolardc') || href.includes('&app=scolardc')) return 'scolardc';
  if (href.includes('?app=congo') || href.includes('&app=congo')) return 'congo';

  return 'congo';
}

export function buildCountryAppUrl(target: CountryAppId): string {
  const url = new URL(window.location.href);
  url.pathname = '/';
  url.hash = '';
  url.searchParams.set('app', target);
  return `${url.pathname}${url.search}`;
}

export function switchCountryApp(target: CountryAppId): void {
  if (typeof window === 'undefined') return;
  const nextUrl = buildCountryAppUrl(target);
  try {
    window.history.pushState({app: target}, '', nextUrl);
  } catch {
    // fallback if pushState is restricted
    window.location.search = `?app=${target}`;
    return;
  }
  window.dispatchEvent(new CustomEvent<CountryAppId>(SWITCH_APP_EVENT, {detail: target}));
}
