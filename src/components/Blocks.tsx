/*
 * Reusable page building blocks: section heading, the sidebar layout, the list of registers,
 * the GLEIF snapshot card, FAQ, support call to action and the "next steps" strip shown before
 * every footer.
 */
import type { ComponentChildren } from 'preact';
import { FAQ_ITEMS } from '../lib/faq';
import { useCountUp } from '../lib/hooks';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { pagePath, type PageId } from '../lib/routes';
import { REGISTERS, type Reach } from '../lib/registers-info';
import { formatDate, formatNumber } from '../lib/safe';
import { gleifSnapshot, isStale } from '../lib/snapshot';
import { GITHUB_SPONSORS_URL, PATRONITE_URL } from '../lib/support';
import { Icon } from './Icon';
import { SectionNav, type SectionItem } from './SectionNav';

export function SectionHeading({ id, title, lead }: { id: string; title: string; lead?: string }) {
  return (
    <header class="section-heading">
      <h2 id={`${id}-title`}>{title}</h2>
      {lead ? <p class="lead-sm">{lead}</p> : null}
    </header>
  );
}

export function SidebarLayout({
  locale,
  items,
  children,
}: {
  locale: Locale;
  items: readonly SectionItem[];
  children: ComponentChildren;
}) {
  return (
    <div class="container sidebar-layout">
      <SectionNav locale={locale} items={items} />
      <div class="sidebar-content">{children}</div>
    </div>
  );
}

const REACH_LABEL: Record<Reach, MessageKey> = {
  browser: 'reach.browser',
  register: 'reach.register',
};

export function ReachBadge({ locale, reach }: { locale: Locale; reach: Reach }) {
  return <span class={`badge reach-${reach}`}>{t(locale, REACH_LABEL[reach])}</span>;
}

export function RegisterList({ locale }: { locale: Locale }) {
  return (
    <ul class="register-list">
      {REGISTERS.map((info) => (
        <li key={info.id}>
          <Icon name={info.icon} size={24} />
          <div class="register-text">
            <h3>
              <a href={`${pagePath(locale, 'registers')}#${info.anchor}`}>
                {t(locale, info.nameKey)}
              </a>
            </h3>
            <p>{t(locale, info.shortKey)}</p>
          </div>
          <ReachBadge locale={locale} reach={info.reach} />
        </li>
      ))}
    </ul>
  );
}

export function SnapshotCard({ locale }: { locale: Locale }) {
  const { value, ref } = useCountUp(gleifSnapshot.polishLeiTotal);
  const stale = isStale(gleifSnapshot);
  return (
    <article class="card snapshot-card">
      <p
        class="big-number"
        ref={(node: HTMLParagraphElement | null) => {
          ref.current = node;
        }}
      >
        <span aria-hidden="true">{formatNumber(value, locale)}</span>
        <span class="sr-only">{formatNumber(gleifSnapshot.polishLeiTotal, locale)}</span>
      </p>
      <p>{t(locale, 'live.snapshotLabel')}</p>
      <p class="muted">
        {t(locale, 'live.snapshotIssued', {
          count: formatNumber(gleifSnapshot.polishLeiIssued, locale),
        })}
      </p>
      <svg class="share-bar" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
        <rect class="share-bar-track" width="100" height="6" />
        <rect
          class="share-bar-fill"
          width={Math.round((gleifSnapshot.polishLeiIssued / gleifSnapshot.polishLeiTotal) * 100)}
          height="6"
        />
      </svg>
      <dl class="share-list">
        <div>
          <dt>
            <span class="share-key share-key-on" aria-hidden="true" />
            {t(locale, 'live.shareIssued')}
          </dt>
          <dd>{formatNumber(gleifSnapshot.polishLeiIssued, locale)}</dd>
        </div>
        <div>
          <dt>
            <span class="share-key" aria-hidden="true" />
            {t(locale, 'live.shareOther')}
          </dt>
          <dd>
            {formatNumber(gleifSnapshot.polishLeiTotal - gleifSnapshot.polishLeiIssued, locale)}
          </dd>
        </div>
      </dl>
      <p class="source-line">
        <Icon name="database" size={16} />
        <span>
          {t(locale, 'live.snapshotSource', {
            date: formatDate(gleifSnapshot.goldenCopyPublishedAt, locale),
          })}{' '}
          <a href={gleifSnapshot.sourceUrl} rel="noopener noreferrer" target="_blank">
            GLEIF
          </a>
          , {gleifSnapshot.license}.
        </span>
      </p>
      {stale ? <p class="badge badge-warn">{t(locale, 'live.stale')}</p> : null}
    </article>
  );
}

export function Faq({ locale }: { locale: Locale }) {
  return (
    <div class="faq">
      {FAQ_ITEMS.map((id) => (
        <details key={id}>
          <summary>
            <span>{t(locale, `faq.${id}.q` as MessageKey)}</span>
            <Icon name="chevron" size={20} />
          </summary>
          <p>{t(locale, `faq.${id}.a` as MessageKey)}</p>
        </details>
      ))}
    </div>
  );
}

export function SupportCta({ locale }: { locale: Locale }) {
  return (
    <section class="cta" aria-labelledby="cta-title">
      <div class="container cta-inner">
        <div>
          <h2 id="cta-title">{t(locale, 'support.title')}</h2>
          <p>{t(locale, 'support.body')}</p>
        </div>
        <div class="cta-actions">
          <a
            class="btn btn-primary"
            href={GITHUB_SPONSORS_URL}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Icon name="heart" size={18} />
            {t(locale, 'support.githubSponsors')}
          </a>
          {PATRONITE_URL ? (
            <a
              class="btn btn-ghost-light"
              href={PATRONITE_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t(locale, 'support.patronite')}
            </a>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function NextSteps({ locale, pages }: { locale: Locale; pages: readonly PageId[] }) {
  return (
    <section class="next-steps" aria-labelledby="next-title">
      <div class="container">
        <h2 id="next-title">{t(locale, 'next.title')}</h2>
        <ul class="next-grid">
          {pages.map((id) => (
            <li key={id}>
              <a class="next-card" href={pagePath(locale, id)}>
                <strong>{t(locale, `next.${id}.title` as MessageKey)}</strong>
                <span>{t(locale, `next.${id}.text` as MessageKey)}</span>
                <Icon name="arrow" size={18} />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
