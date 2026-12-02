/*
 * Inner-page header: the same dark band and licensed photograph as the home hero, with the
 * page title, a short lead, the data date where the page has one, an optional overlay on
 * the photo and three figures that count up once when they come into view.
 */
import type { ComponentChildren } from 'preact';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { HeroPicture, Tile } from './Hero';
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
  eyebrow,
  title,
  lead,
  updated,
  figures,
  overlay,
  focus = 'center',
}: {
  locale: Locale;
  eyebrow: MessageKey;
  title: MessageKey;
  lead: MessageKey;
  updated?: string;
  figures: readonly HeroFigure[];
  overlay?: ComponentChildren;
  focus?: 'top' | 'center' | 'bottom';
}) {
  return (
    <section class="hero page-hero" aria-labelledby="page-title">
      <div class="container page-hero-grid">
        <div class="page-hero-copy">
          <p class="eyebrow eyebrow-light">{t(locale, eyebrow)}</p>
          <h1 id="page-title">{t(locale, title)}</h1>
          <p class="lead lead-light">{t(locale, lead)}</p>
          {updated ? <p class="page-meta page-meta-light">{updated}</p> : null}
        </div>
        <div class={`hero-visual page-hero-visual focus-${focus}`}>
          <HeroPicture alt={t(locale, 'pageHero.imageAlt')} />
          {overlay ? <div class="page-hero-overlay">{overlay}</div> : null}
        </div>
      </div>
      <div class="container">
        <ul class="tiles page-tiles" aria-label={t(locale, 'pageHero.figuresLabel')}>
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
    </section>
  );
}
