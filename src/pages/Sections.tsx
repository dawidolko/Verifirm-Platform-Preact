/*
 * Inner pages of Verifirm: How it works, Registers, Examples, Sources, Support, Accessibility
 * and the 404 page. Every inner page opens with the photo header and three figures, uses the
 * section sidebar and ends with a next-steps strip.
 */
import { useEffect, useState } from 'preact/hooks';
import credits from '../../data/credits.json';
import {
  NextSteps,
  ReachBadge,
  Reveal,
  SectionHeading,
  SidebarLayout,
  SnapshotCard,
  SupportCta,
} from '../components/Blocks';
import { ExampleCard } from '../components/ExampleCard';
import { Icon } from '../components/Icon';
import { PageHero, type HeroFigure } from '../components/PageHero';
import { Pagination, PAGE_SIZES } from '../components/Pagination';
import type { SectionItem } from '../components/SectionNav';
import { Stamp } from '../components/Stamp';
import { SupportIcon } from '../components/SupportIcon';
import { EXAMPLE_CASES } from '../lib/examples';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { pagePath } from '../lib/routes';
import { REGISTERS } from '../lib/registers-info';
import { formatDate } from '../lib/safe';
import { gleifSnapshot, isStale } from '../lib/snapshot';
import {
  BUYCOFFEE_URL,
  GITHUB_ISSUES_URL,
  GITHUB_REPO_URL,
  GITHUB_SPONSORS_URL,
  PATRONITE_URL,
} from '../lib/support';
import type { VerdictLevel } from '../../worker/src/types';

const LEVELS: readonly VerdictLevel[] = ['clear', 'check', 'stop', 'incomplete'];

const CREDIT_TEXT: Record<string, { title: MessageKey; license: MessageKey; usage: MessageKey }> = {
  hero: { title: 'credit.hero.title', license: 'credit.hero.license', usage: 'credit.hero.usage' },
};

function leiFigure(locale: Locale): HeroFigure {
  return {
    icon: 'database',
    value: gleifSnapshot.polishLeiTotal,
    labelKey: 'pageHero.lei',
    note: t(locale, 'pageHero.leiNote', {
      date: formatDate(gleifSnapshot.goldenCopyPublishedAt, locale),
    }),
    stale: isStale(gleifSnapshot),
  };
}

function figure(locale: Locale, icon: HeroFigure['icon'], value: number, key: string): HeroFigure {
  return {
    icon,
    value,
    labelKey: `pageHero.${key}` as MessageKey,
    note: t(locale, `pageHero.${key}Note` as MessageKey),
  };
}

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a class="link-arrow" href={href} rel="noopener noreferrer" target="_blank">
      {children}
      <Icon name="external" size={16} />
    </a>
  );
}

function Paragraphs({ locale, keys }: { locale: Locale; keys: readonly MessageKey[] }) {
  return (
    <>
      {keys.map((key) => (
        <p key={key}>{t(locale, key)}</p>
      ))}
    </>
  );
}

const HOW_SECTIONS: readonly SectionItem[] = [
  { id: 'steps', key: 'sections.steps' },
  { id: 'checksums', key: 'sections.checksums' },
  { id: 'verdicts', key: 'sections.verdicts' },
  { id: 'bank', key: 'sections.bank' },
  { id: 'privacy', key: 'sections.privacy' },
  { id: 'limits', key: 'sections.limits' },
];

export function HowItWorks({ locale }: { locale: Locale }) {
  return (
    <>
      <PageHero
        locale={locale}
        page="how-it-works"
        title="how.pageTitle"
        lead="how.pageLead"
        overlay={<Stamp locale={locale} level="clear" example compact />}
        figures={[
          figure(locale, 'search', 6, 'how.kinds'),
          figure(locale, 'shield', LEVELS.length, 'how.verdicts'),
          figure(locale, 'lock', 0, 'how.stored'),
        ]}
      />
      <SidebarLayout locale={locale} items={HOW_SECTIONS}>
        <section id="steps" class="section" aria-labelledby="steps-title">
          <SectionHeading id="steps" title={t(locale, 'howPage.steps.title')} />
          <ol class="long-steps">
            {(['one', 'two', 'three', 'four'] as const).map((id) => (
              <li key={id}>
                <Reveal class="card">
                  <h3>{t(locale, `howPage.step.${id}.title` as MessageKey)}</h3>
                  <p>{t(locale, `howPage.step.${id}.text` as MessageKey)}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </section>

        <section id="checksums" class="section" aria-labelledby="checksums-title">
          <SectionHeading
            id="checksums"
            title={t(locale, 'howPage.checksums.title')}
            lead={t(locale, 'howPage.checksums.lead')}
          />
          <div
            class="table-scroll"
            role="region"
            tabIndex={0}
            aria-label={t(locale, 'howPage.checksums.title')}
          >
            <table class="stack-table">
              <caption class="sr-only">{t(locale, 'howPage.checksums.title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t(locale, 'howPage.checksums.colId')}</th>
                  <th scope="col">{t(locale, 'howPage.checksums.colRule')}</th>
                </tr>
              </thead>
              <tbody>
                {(['nip', 'krs', 'regon', 'vat', 'lei', 'nrb'] as const).map((id) => (
                  <tr key={id}>
                    <th scope="row">{t(locale, `howPage.checksums.${id}.name` as MessageKey)}</th>
                    <td data-label={t(locale, 'howPage.checksums.colRule')}>
                      {t(locale, `howPage.checksums.${id}.rule` as MessageKey)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="verdicts" class="section" aria-labelledby="verdicts-title">
          <SectionHeading
            id="verdicts"
            title={t(locale, 'howPage.verdicts.title')}
            lead={t(locale, 'howPage.verdicts.lead')}
          />
          <ul class="verdict-rules">
            {LEVELS.map((level) => (
              <li key={level}>
                <Reveal class="rule-row">
                  <Stamp locale={locale} level={level} />
                  <p>{t(locale, `howPage.verdicts.${level}` as MessageKey)}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </section>

        <section id="bank" class="section" aria-labelledby="bank-title">
          <SectionHeading id="bank" title={t(locale, 'howPage.bank.title')} />
          <Paragraphs locale={locale} keys={['howPage.bank.p1', 'howPage.bank.p2']} />
        </section>

        <section id="privacy" class="section" aria-labelledby="privacy-title">
          <SectionHeading id="privacy" title={t(locale, 'howPage.privacy.title')} />
          <ul class="check-list">
            {(['one', 'two', 'three', 'four'] as const).map((id) => (
              <li key={id}>
                <Icon name="lock" size={18} />
                <span>{t(locale, `howPage.privacy.${id}` as MessageKey)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section id="limits" class="section" aria-labelledby="limits-title">
          <SectionHeading id="limits" title={t(locale, 'howPage.limits.title')} />
          <Paragraphs locale={locale} keys={['howPage.limits.p1', 'howPage.limits.p2']} />
        </section>
      </SidebarLayout>
      <NextSteps locale={locale} pages={['registers', 'examples', 'sources']} />
    </>
  );
}

const REGISTER_SECTIONS: readonly SectionItem[] = [
  { id: 'compare', key: 'sections.compare' },
  { id: 'krs', key: 'reg.krs.name' },
  { id: 'vat', key: 'reg.vat.name' },
  { id: 'vies', key: 'reg.vies.name' },
  { id: 'gleif', key: 'reg.gleif.name' },
];

export function Registers({ locale }: { locale: Locale }) {
  return (
    <>
      <PageHero
        locale={locale}
        page="registers"
        title="regs.pageTitle"
        lead="regs.pageLead"
        figures={[
          figure(locale, 'building', REGISTERS.length, 'registers.count'),
          figure(
            locale,
            'globe',
            REGISTERS.filter((info) => info.reach === 'browser').length,
            'registers.direct',
          ),
          leiFigure(locale),
        ]}
      />
      <SidebarLayout locale={locale} items={REGISTER_SECTIONS}>
        <section id="compare" class="section" aria-labelledby="compare-title">
          <SectionHeading
            id="compare"
            title={t(locale, 'regsPage.compare.title')}
            lead={t(locale, 'regsPage.compare.lead')}
          />
          <div
            class="table-scroll"
            role="region"
            tabIndex={0}
            aria-label={t(locale, 'regsPage.compare.title')}
          >
            <table class="stack-table">
              <caption class="sr-only">{t(locale, 'regsPage.compare.title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t(locale, 'regsPage.colRegister')}</th>
                  <th scope="col">{t(locale, 'regsPage.colAnswers')}</th>
                  <th scope="col">{t(locale, 'regsPage.colReach')}</th>
                </tr>
              </thead>
              <tbody>
                {REGISTERS.map((info) => (
                  <tr key={info.id}>
                    <th scope="row">
                      <a href={`#${info.anchor}`}>{t(locale, info.nameKey)}</a>
                    </th>
                    <td data-label={t(locale, 'regsPage.colAnswers')}>
                      {t(locale, info.shortKey)}
                    </td>
                    <td data-label={t(locale, 'regsPage.colReach')}>
                      <ReachBadge locale={locale} reach={info.reach} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {REGISTERS.map((info) => (
          <section
            key={info.id}
            id={info.anchor}
            class="section"
            aria-labelledby={`${info.anchor}-title`}
          >
            <Reveal class="card register-detail">
              <div class="detail-head">
                <span class="card-icon">
                  <Icon name={info.icon} size={24} />
                </span>
                <h2 id={`${info.anchor}-title`}>{t(locale, info.nameKey)}</h2>
                <ReachBadge locale={locale} reach={info.reach} />
              </div>
              <dl class="detail-list">
                <div>
                  <dt>{t(locale, 'regsPage.tells')}</dt>
                  <dd>{t(locale, info.tellsKey)}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'regsPage.limits')}</dt>
                  <dd>{t(locale, info.limitsKey)}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'regsPage.use')}</dt>
                  <dd>{t(locale, info.useKey)}</dd>
                </div>
                <div>
                  <dt>{t(locale, 'regsPage.access')}</dt>
                  <dd>{t(locale, info.accessKey)}</dd>
                </div>
              </dl>
              <p class="link-row">
                <ExternalLink href={info.homeUrl}>{t(locale, 'regsPage.official')}</ExternalLink>
                <ExternalLink href={info.docsUrl}>{t(locale, 'regsPage.docs')}</ExternalLink>
              </p>
            </Reveal>
          </section>
        ))}
      </SidebarLayout>
      <NextSteps locale={locale} pages={['how-it-works', 'examples', 'sources']} />
    </>
  );
}

const EXAMPLE_SECTIONS: readonly SectionItem[] = [
  { id: 'read', key: 'sections.read' },
  { id: 'cases', key: 'sections.cases' },
];

function readUrlState(): { page: number; size: number } {
  const params = new URLSearchParams(window.location.search);
  const size = Number(params.get('size'));
  const page = Number(params.get('page'));
  return {
    size: PAGE_SIZES.includes(size) ? size : PAGE_SIZES[0],
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

export function Examples({ locale }: { locale: Locale }) {
  const [view, setView] = useState({ page: 1, size: PAGE_SIZES[0] });
  const last = Math.max(1, Math.ceil(EXAMPLE_CASES.length / view.size));
  const page = Math.min(view.page, last);

  useEffect(() => {
    setView(readUrlState());
  }, []);

  function change(nextPage: number, nextSize: number) {
    setView({ page: nextPage, size: nextSize });
    const params = new URLSearchParams();
    if (nextPage > 1) params.set('page', String(nextPage));
    if (nextSize !== PAGE_SIZES[0]) params.set('size', String(nextSize));
    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${query ? `?${query}` : ''}#cases`,
    );
    document.getElementById('cases-title')?.scrollIntoView({ block: 'start' });
  }

  const slice = EXAMPLE_CASES.slice((page - 1) * view.size, page * view.size);

  return (
    <>
      <PageHero
        locale={locale}
        page="examples"
        title="examples.pageTitle"
        lead="examples.pageLead"
        overlay={<Stamp locale={locale} level="check" example compact />}
        figures={[
          figure(locale, 'list', EXAMPLE_CASES.length, 'examples.cases'),
          figure(locale, 'shield', LEVELS.length, 'examples.verdicts'),
          figure(locale, 'building', REGISTERS.length, 'examples.registers'),
        ]}
      />
      <SidebarLayout locale={locale} items={EXAMPLE_SECTIONS}>
        <section id="read" class="section" aria-labelledby="read-title">
          <SectionHeading id="read" title={t(locale, 'examplesPage.read.title')} />
          <p class="notice">
            <Icon name="info" size={18} />
            <span>{t(locale, 'examplesPage.read.note')}</span>
          </p>
          <ul class="legend">
            {LEVELS.map((level) => (
              <li key={level}>
                <Stamp locale={locale} level={level} />
              </li>
            ))}
          </ul>
        </section>

        <section id="cases" class="section" aria-labelledby="cases-title">
          <SectionHeading
            id="cases"
            title={t(locale, 'examplesPage.cases.title')}
            lead={t(locale, 'examplesPage.cases.lead')}
          />
          <ul class="case-list case-grid">
            {slice.map((example) => (
              <li key={example.id}>
                <ExampleCard locale={locale} example={example} />
              </li>
            ))}
          </ul>
          <Pagination
            locale={locale}
            total={EXAMPLE_CASES.length}
            page={page}
            size={view.size}
            onChange={change}
          />
        </section>
      </SidebarLayout>
      <NextSteps locale={locale} pages={['how-it-works', 'registers', 'home']} />
    </>
  );
}

const SOURCE_SECTIONS: readonly SectionItem[] = [
  { id: 'registers', key: 'sections.registers' },
  { id: 'snapshot', key: 'sections.snapshot' },
  { id: 'credits', key: 'sections.credits' },
  { id: 'terms', key: 'sections.terms' },
];

export function Sources({ locale }: { locale: Locale }) {
  return (
    <>
      <PageHero
        locale={locale}
        page="sources"
        title="sources.pageTitle"
        lead="sources.pageLead"
        updated={t(locale, 'sources.updated', {
          date: formatDate(gleifSnapshot.fetchedAt, locale),
        })}
        figures={[
          figure(locale, 'building', REGISTERS.length, 'sources.registers'),
          leiFigure(locale),
          figure(locale, 'file', credits.length, 'sources.photos'),
        ]}
      />
      <SidebarLayout locale={locale} items={SOURCE_SECTIONS}>
        <section id="registers" class="section" aria-labelledby="registers-title">
          <SectionHeading
            id="registers"
            title={t(locale, 'sourcesPage.registers.title')}
            lead={t(locale, 'sourcesPage.registers.lead')}
          />
          <div
            class="table-scroll"
            role="region"
            tabIndex={0}
            aria-label={t(locale, 'sourcesPage.registers.title')}
          >
            <table class="stack-table">
              <caption class="sr-only">{t(locale, 'sourcesPage.registers.title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t(locale, 'regsPage.colRegister')}</th>
                  <th scope="col">{t(locale, 'regsPage.access')}</th>
                  <th scope="col">{t(locale, 'regsPage.colReach')}</th>
                  <th scope="col">{t(locale, 'sourcesPage.colLinks')}</th>
                </tr>
              </thead>
              <tbody>
                {REGISTERS.map((info) => (
                  <tr key={info.id}>
                    <th scope="row">{t(locale, info.nameKey)}</th>
                    <td data-label={t(locale, 'regsPage.access')}>{t(locale, info.accessKey)}</td>
                    <td data-label={t(locale, 'regsPage.colReach')}>
                      <ReachBadge locale={locale} reach={info.reach} />
                    </td>
                    <td class="link-cell" data-label={t(locale, 'sourcesPage.colLinks')}>
                      <ExternalLink href={info.homeUrl}>
                        {t(locale, 'regsPage.official')}
                      </ExternalLink>
                      <ExternalLink href={info.docsUrl}>{t(locale, 'regsPage.docs')}</ExternalLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="snapshot" class="section" aria-labelledby="snapshot-title">
          <SectionHeading
            id="snapshot"
            title={t(locale, 'sourcesPage.snapshot.title')}
            lead={t(locale, 'sourcesPage.snapshot.lead')}
          />
          <SnapshotCard locale={locale} />
        </section>

        <section id="credits" class="section" aria-labelledby="credits-title">
          <SectionHeading
            id="credits"
            title={t(locale, 'sourcesPage.credits.title')}
            lead={t(locale, 'sourcesPage.credits.lead')}
          />
          <ul class="credit-list">
            {credits.map((credit) => {
              const text = CREDIT_TEXT[credit.id];
              return (
                <li key={credit.sourceUrl} class="card">
                  <h3>{text ? t(locale, text.title) : credit.title}</h3>
                  <dl class="meta-list">
                    <div>
                      <dt>{t(locale, 'sourcesPage.credits.author')}</dt>
                      <dd>{credit.author}</dd>
                    </div>
                    <div>
                      <dt>{t(locale, 'sourcesPage.credits.license')}</dt>
                      <dd>
                        <a href={credit.licenseUrl} rel="noopener noreferrer" target="_blank">
                          {text ? t(locale, text.license) : credit.license}
                        </a>
                      </dd>
                    </div>
                    <div>
                      <dt>{t(locale, 'sourcesPage.credits.source')}</dt>
                      <dd>
                        <a href={credit.sourceUrl} rel="noopener noreferrer" target="_blank">
                          Wikimedia Commons
                        </a>
                      </dd>
                    </div>
                    {text ? (
                      <div>
                        <dt>{t(locale, 'sourcesPage.credits.usage')}</dt>
                        <dd>{t(locale, text.usage)}</dd>
                      </div>
                    ) : null}
                  </dl>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="terms" class="section" aria-labelledby="terms-title">
          <SectionHeading id="terms" title={t(locale, 'sourcesPage.terms.title')} />
          <Paragraphs locale={locale} keys={['sourcesPage.terms.p1', 'sourcesPage.terms.p2']} />
        </section>
      </SidebarLayout>
      <NextSteps locale={locale} pages={['registers', 'how-it-works', 'support']} />
    </>
  );
}

const SUPPORT_SECTIONS: readonly SectionItem[] = [
  { id: 'why', key: 'sections.why' },
  { id: 'ways', key: 'sections.ways' },
  { id: 'free', key: 'sections.free' },
];

export function Support({ locale }: { locale: Locale }) {
  return (
    <>
      <PageHero
        locale={locale}
        page="support"
        title="support.pageTitle"
        lead="support.pageLead"
        figures={[
          figure(locale, 'lock', 0, 'support.ads'),
          figure(locale, 'heart', 0, 'support.paid'),
          figure(locale, 'globe', 2, 'support.languages'),
        ]}
      />
      <SidebarLayout locale={locale} items={SUPPORT_SECTIONS}>
        <section id="why" class="section" aria-labelledby="why-title">
          <SectionHeading id="why" title={t(locale, 'supportPage.why.title')} />
          <Paragraphs locale={locale} keys={['supportPage.why.p1', 'supportPage.why.p2']} />
        </section>
        <section id="ways" class="section" aria-labelledby="ways-title">
          <SectionHeading id="ways" title={t(locale, 'supportPage.ways.title')} />
          <div class="card-grid">
            <Reveal class="card">
              <div class="card-icon">
                <Icon name="heart" size={24} />
              </div>
              <h3>{t(locale, 'support.githubSponsors')}</h3>
              <p>{t(locale, 'supportPage.ways.sponsors')}</p>
              <a
                class="btn btn-primary"
                href={GITHUB_SPONSORS_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t(locale, 'supportPage.ways.open')}
              </a>
            </Reveal>
            <Reveal class="card" delay={1}>
              <div class="card-icon">
                <SupportIcon name="cup" size={24} />
              </div>
              <h3>Buy Coffee</h3>
              <p>{t(locale, 'supportPage.ways.coffee')}</p>
              <a
                class="btn btn-primary"
                href={BUYCOFFEE_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t(locale, 'supportPage.ways.coffeeOpen')}
              </a>
            </Reveal>
            {PATRONITE_URL ? (
              <Reveal class="card" delay={1}>
                <div class="card-icon">
                  <Icon name="heart" size={24} />
                </div>
                <h3>{t(locale, 'support.patronite')}</h3>
                <p>{t(locale, 'supportPage.ways.patronite')}</p>
                <a
                  class="btn btn-primary"
                  href={PATRONITE_URL}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t(locale, 'supportPage.ways.open')}
                </a>
              </Reveal>
            ) : null}
            <Reveal class="card" delay={2}>
              <div class="card-icon">
                <Icon name="code" size={24} />
              </div>
              <h3>{t(locale, 'supportPage.ways.codeTitle')}</h3>
              <p>{t(locale, 'supportPage.ways.code')}</p>
              <a
                class="btn btn-secondary"
                href={GITHUB_REPO_URL}
                rel="noopener noreferrer"
                target="_blank"
              >
                {t(locale, 'footer.sourceCode')}
              </a>
            </Reveal>
          </div>
        </section>
        <section id="free" class="section" aria-labelledby="free-title">
          <SectionHeading id="free" title={t(locale, 'supportPage.free.title')} />
          <ul class="check-list">
            {(['one', 'two', 'three'] as const).map((id) => (
              <li key={id}>
                <Icon name="check" size={18} />
                <span>{t(locale, `supportPage.free.${id}` as MessageKey)}</span>
              </li>
            ))}
          </ul>
        </section>
      </SidebarLayout>
      <SupportCta locale={locale} />
      <NextSteps locale={locale} pages={['home', 'sources', 'accessibility']} />
    </>
  );
}

const A11Y_SECTIONS: readonly SectionItem[] = [
  { id: 'commitment', key: 'sections.commitment' },
  { id: 'tested', key: 'sections.tested' },
  { id: 'keyboard', key: 'sections.keyboard' },
  { id: 'panel', key: 'sections.panel' },
  { id: 'feedback', key: 'sections.feedback' },
];

export function Accessibility({ locale }: { locale: Locale }) {
  return (
    <>
      <PageHero
        locale={locale}
        page="accessibility"
        title="a11y.pageTitle"
        lead="a11y.pageLead"
        figures={[
          figure(locale, 'check', 0, 'a11y.violations'),
          figure(locale, 'list', 320, 'a11y.width'),
          figure(locale, 'shield', 2, 'a11y.themes'),
        ]}
      />
      <SidebarLayout locale={locale} items={A11Y_SECTIONS}>
        <section id="commitment" class="section" aria-labelledby="commitment-title">
          <SectionHeading id="commitment" title={t(locale, 'a11yPage.commitment.title')} />
          <Paragraphs locale={locale} keys={['a11yPage.commitment.p1', 'a11yPage.commitment.p2']} />
        </section>
        <section id="tested" class="section" aria-labelledby="tested-title">
          <SectionHeading id="tested" title={t(locale, 'a11yPage.tested.title')} />
          <ul class="check-list">
            {(['one', 'two', 'three', 'four'] as const).map((id) => (
              <li key={id}>
                <Icon name="check" size={18} />
                <span>{t(locale, `a11yPage.tested.${id}` as MessageKey)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section id="keyboard" class="section" aria-labelledby="keyboard-title">
          <SectionHeading id="keyboard" title={t(locale, 'a11yPage.keyboard.title')} />
          <ul class="check-list">
            {(['one', 'two', 'three'] as const).map((id) => (
              <li key={id}>
                <Icon name="list" size={18} />
                <span>{t(locale, `a11yPage.keyboard.${id}` as MessageKey)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section id="panel" class="section" aria-labelledby="panel-title">
          <SectionHeading id="panel" title={t(locale, 'a11yPage.panel.title')} />
          <Paragraphs locale={locale} keys={['a11yPage.panel.p1']} />
        </section>
        <section id="feedback" class="section" aria-labelledby="feedback-title">
          <SectionHeading id="feedback" title={t(locale, 'a11yPage.feedback.title')} />
          <p>{t(locale, 'a11yPage.feedback.p1')}</p>
          <p>
            <ExternalLink href={GITHUB_ISSUES_URL}>
              {t(locale, 'a11yPage.feedback.link')}
            </ExternalLink>
          </p>
        </section>
      </SidebarLayout>
      <NextSteps locale={locale} pages={['home', 'how-it-works', 'support']} />
    </>
  );
}

export function NotFound({ locale }: { locale: Locale }) {
  return (
    <section class="page-header not-found" aria-labelledby="page-title">
      <div class="container">
        <p class="eyebrow">404</p>
        <h1 id="page-title">{t(locale, 'notFound.title')}</h1>
        <p class="lead">{t(locale, 'notFound.text')}</p>
        <p>
          <a class="btn btn-primary" href={pagePath(locale, 'home')}>
            {t(locale, 'notFound.home')}
          </a>
        </p>
      </div>
    </section>
  );
}
