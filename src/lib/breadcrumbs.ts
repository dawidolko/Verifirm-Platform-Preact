/*
 * The breadcrumb trail of an inner page: the home page, then the page itself. The visible
 * breadcrumb in the page header and the BreadcrumbList JSON-LD both read this list, so
 * the two always say the same. The home page and the 404 page have no trail.
 */
import { t, type MessageKey } from './i18n';
import { pagePath, type Locale, type PageId } from './routes';

export interface Crumb {
  name: string;
  path: string;
}

const LABELS: Partial<Record<PageId, MessageKey>> = {
  'how-it-works': 'nav.how',
  registers: 'nav.registers',
  examples: 'nav.examples',
  sources: 'nav.sources',
  support: 'nav.support',
  accessibility: 'nav.accessibility',
};

export function breadcrumbTrail(locale: Locale, id: PageId): Crumb[] {
  const label = LABELS[id];
  if (!label) return [];
  return [
    { name: t(locale, 'breadcrumb.home'), path: pagePath(locale, 'home') },
    { name: t(locale, label), path: pagePath(locale, id) },
  ];
}
