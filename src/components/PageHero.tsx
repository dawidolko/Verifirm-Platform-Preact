/*
 * Inner-page header: the dark band of the home hero with the breadcrumb, the page title, a
 * short lead and
 * the data date where the page has one. Beside it sits a summary slip, a sheet of paper
 * ruled like a register extract, that holds three figures (they count up once when they
 * come into view) and, on some pages, an example verdict stamp pressed onto it.
 */
import type { ComponentChildren } from 'preact';
import { breadcrumbTrail } from '../lib/breadcrumbs';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import type { PageId } from '../lib/routes';
import { Tile } from './Hero';
import type { IconName } from './Icon';

export interface HeroFigure {
  icon: IconName;
  value: number;
  labelKey: MessageKey;
  note: string;
  stale?: boolean;
}

export function PageHero({
  locale,
  page,
  title,
  lead,
  updated,
  figures,
  overlay,
}: {
  locale: Locale;
  page: PageId;
  title: MessageKey;
  lead: MessageKey;
  updated?: string;
  figures: readonly HeroFigure[];
  overlay?: ComponentChildren;
}) {
  return (
    <section class="hero page-hero" aria-labelledby="page-title">
      <div class="container page-hero-grid">
        <div class="page-hero-copy">
          <Breadcrumbs locale={locale} page={page} />
          <h1 id="page-title">{t(locale, title)}</h1>
          <p class="lead lead-light">{t(locale, lead)}</p>
          {updated ? <p class="page-meta page-meta-light">{updated}</p> : null}
        </div>
        <div class={`slip${overlay ? ' slip-stamped' : ''}`}>
          {overlay ? <div class="slip-stamp">{overlay}</div> : null}
          <ul class="slip-figures" aria-label={t(locale, 'pageHero.figuresLabel')}>
            {figures.map((figure) => (
              <Tile
                key={figure.labelKey}
                locale={locale}
                icon={figure.icon}
                value={figure.value}
                labelKey={figure.labelKey}
                note={figure.note}
                stale={figure.stale}
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Breadcrumbs({ locale, page }: { locale: Locale; page: PageId }) {
  const trail = breadcrumbTrail(locale, page);
  if (trail.length < 2) return null;
  return (
    <nav class="crumbs" aria-label={t(locale, 'breadcrumb.label')}>
      <ol>
        {trail.map((crumb, index) => (
          <li key={crumb.path}>
            {index < trail.length - 1 ? (
              <a href={crumb.path}>{crumb.name}</a>
            ) : (
              <span aria-current="page">{crumb.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
