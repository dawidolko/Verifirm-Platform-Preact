/*
 * Home hero: headline, search widget, licensed photograph of a business district with a
 * specimen result slip (an example verdict stamp over three ruled register rows) and a
 * ruled strip of four live figures. The slip is labelled as an example. The figure tile is
 * shared with the inner-page summary slip.
 */
import type { ComponentChildren } from 'preact';
import { useCountUp } from '../lib/hooks';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { formatDate, formatNumber } from '../lib/safe';
import { REGISTERS } from '../lib/registers-info';
import { gleifSnapshot, isStale } from '../lib/snapshot';
import { Icon, type IconName } from './Icon';
import { Stamp } from './Stamp';

export function Tile({
  locale,
  icon,
  value,
  labelKey,
  note,
  stale = false,
}: {
  locale: Locale;
  icon: IconName;
  value: number;
  labelKey: MessageKey;
  note: string;
  stale?: boolean;
}) {
  const { value: shown, ref } = useCountUp(value);
  return (
    <li class="tile">
      <Icon name={icon} size={22} />
      <p
        class="tile-value"
        ref={(node: HTMLParagraphElement | null) => {
          ref.current = node;
        }}
      >
        <span aria-hidden="true">{formatNumber(shown, locale)}</span>
        <span class="sr-only">{formatNumber(value, locale)}</span>
      </p>
      <p class="tile-label">{t(locale, labelKey)}</p>
      <p class="tile-note">
        {note}
        {stale ? <span class="badge badge-warn"> {t(locale, 'live.stale')}</span> : null}
      </p>
    </li>
  );
}

export function HeroPicture({ alt }: { alt: string }) {
  return (
    <picture>
      <source
        type="image/avif"
        srcset="/img/hero-480.avif 480w, /img/hero-800.avif 800w, /img/hero-1200.avif 1200w"
        sizes="(min-width: 60rem) 40vw, 100vw"
      />
      <source
        type="image/webp"
        srcset="/img/hero-480.webp 480w, /img/hero-800.webp 800w, /img/hero-1200.webp 1200w"
        sizes="(min-width: 60rem) 40vw, 100vw"
      />
      <img
        src="/img/hero-800.jpg"
        srcset="/img/hero-480.jpg 480w, /img/hero-800.jpg 800w, /img/hero-1200.jpg 1200w"
        sizes="(min-width: 60rem) 40vw, 100vw"
        width="800"
        height="857"
        alt={alt}
        fetchpriority="high"
        decoding="async"
      />
    </picture>
  );
}

export function Hero({ locale, widget }: { locale: Locale; widget: ComponentChildren }) {
  const snapshotDate = formatDate(gleifSnapshot.goldenCopyPublishedAt, locale);
  return (
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow eyebrow-light">{t(locale, 'hero.eyebrow')}</p>
          <h1 id="hero-title">{t(locale, 'hero.title')}</h1>
          <p class="lead lead-light">{t(locale, 'hero.lead')}</p>
          {widget}
        </div>

        <div class="hero-visual">
          <HeroPicture alt={t(locale, 'hero.imageAlt')} />
          <div class="hero-stamp specimen">
            <Stamp locale={locale} level="clear" example animate />
            <p class="specimen-title">{t(locale, 'hero.specimenTitle')}</p>
            <ul class="mini-checks" aria-label={t(locale, 'hero.exampleChecks')}>
              <li>
                <span>{t(locale, 'hero.rowKrs')}</span>
                <span class="mini-check-value">
                  <Icon name="check" size={16} />
                  {t(locale, 'hero.checkKrs')}
                </span>
              </li>
              <li>
                <span>{t(locale, 'hero.rowVat')}</span>
                <span class="mini-check-value">
                  <Icon name="check" size={16} />
                  {t(locale, 'hero.checkVat')}
                </span>
              </li>
              <li>
                <span>{t(locale, 'hero.rowAccount')}</span>
                <span class="mini-check-value">
                  <Icon name="check" size={16} />
                  {t(locale, 'hero.checkAccount')}
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div class="container">
        <ul class="tiles" aria-label={t(locale, 'tiles.label')}>
          <Tile
            locale={locale}
            icon="database"
            value={gleifSnapshot.polishLeiTotal}
            labelKey="tiles.lei"
            note={t(locale, 'tiles.leiNote', { date: snapshotDate })}
            stale={isStale(gleifSnapshot)}
          />
          <Tile
            locale={locale}
            icon="building"
            value={REGISTERS.length}
            labelKey="tiles.registers"
            note={t(locale, 'tiles.registersNote')}
          />
          <Tile
            locale={locale}
            icon="globe"
            value={REGISTERS.filter((info) => info.reach === 'browser').length}
            labelKey="tiles.direct"
            note={t(locale, 'tiles.directNote')}
          />
          <Tile
            locale={locale}
            icon="lock"
            value={0}
            labelKey="tiles.stored"
            note={t(locale, 'tiles.storedNote')}
          />
        </ul>
      </div>
    </section>
  );
}
