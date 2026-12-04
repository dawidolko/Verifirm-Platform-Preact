/*
 * Inner-page header: the dark band of the home hero with the page title, a short lead and
 * the data date where the page has one. Beside it sits a summary slip, a sheet of paper
 * ruled like a register extract, that holds three figures (they count up once when they
 * come into view) and, on some pages, an example verdict stamp pressed onto it.
 */
import type { ComponentChildren } from 'preact';
import { t, type Locale, type MessageKey } from '../lib/i18n';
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
  title,
  lead,
  updated,
  figures,
  overlay,
}: {
  locale: Locale;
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
