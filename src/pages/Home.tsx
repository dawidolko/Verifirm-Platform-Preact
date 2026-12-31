/*
 * Home page: hero with the search widget, result panel, how a check works, the list of registers
 * with the way each one is reached, one example check per verdict, FAQ and the support call to
 * action.
 */
import { useRef, useState } from 'preact/hooks';
import type { LookupResponse } from '../../worker/src/types';
import {
  Faq,
  NextSteps,
  RegisterList,
  SectionHeading,
  SidebarLayout,
  SupportCta,
} from '../components/Blocks';
import { ExampleRow } from '../components/ExampleRow';
import { Hero } from '../components/Hero';
import { Icon, type IconName } from '../components/Icon';
import { ResultPanel } from '../components/ResultPanel';
import { SearchWidget, type WidgetState } from '../components/SearchWidget';
import { EXAMPLE_CASES, LEVELS, type ExampleCase } from '../lib/examples';
import { LookupError, runLookup } from '../lib/lookup';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { pagePath } from '../lib/routes';
import type { SectionItem } from '../components/SectionNav';

const SECTIONS: readonly SectionItem[] = [
  { id: 'how', key: 'sections.how' },
  { id: 'registers', key: 'sections.registers' },
  { id: 'examples', key: 'sections.examples' },
  { id: 'faq', key: 'sections.faq' },
];

const STEPS: readonly { id: string; icon: IconName }[] = [
  { id: 'enter', icon: 'search' },
  { id: 'ask', icon: 'building' },
  { id: 'decide', icon: 'shield' },
];

const TEASER_CASES = LEVELS.map((level) =>
  EXAMPLE_CASES.find((example) => example.level === level),
).filter((example): example is ExampleCase => example !== undefined);

export function Home({ locale }: { locale: Locale }) {
  const [state, setState] = useState<WidgetState>({
    query: '',
    account: '',
    loading: false,
    error: null,
  });
  const [result, setResult] = useState<{ data: LookupResponse; accountGiven: boolean } | null>(
    null,
  );
  const resultRef = useRef<HTMLElement | null>(null);
  const controller = useRef<AbortController | null>(null);

  function patch(update: Partial<WidgetState>) {
    setState((current) => ({ ...current, ...update }));
  }

  async function submit() {
    controller.current?.abort();
    const abort = new AbortController();
    controller.current = abort;
    patch({ loading: true, error: null });
    setResult(null);
    try {
      const payload = await runLookup(state.query, state.account, abort.signal);
      setResult({ data: payload, accountGiven: state.account.trim() !== '' });
      patch({ loading: false });
      window.requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
        document.getElementById('result-heading')?.focus({ preventScroll: true });
      });
    } catch (error) {
      if (abort.signal.aborted) return;
      const code = error instanceof LookupError ? error.code : 'network';
      const key: MessageKey =
        code === 'rate_limited'
          ? 'api.rateLimited'
          : code === 'invalid'
            ? 'api.invalid'
            : 'api.error';
      patch({ loading: false, error: t(locale, key) });
    }
  }

  function startAgain() {
    patch({ query: '', account: '', error: null });
    setResult(null);
    window.requestAnimationFrame(() => {
      document.getElementById('verify')?.scrollIntoView({ block: 'start', behavior: 'auto' });
      document.getElementById('company-id')?.focus({ preventScroll: true });
    });
  }

  return (
    <>
      <Hero
        locale={locale}
        widget={<SearchWidget locale={locale} state={state} onChange={patch} onSubmit={submit} />}
      />

      {result ? (
        <section class="result-section" id="result" ref={resultRef} aria-labelledby="result-title">
          <div class="container">
            <h2 id="result-title" class="sr-only">
              {t(locale, 'result.title')}
            </h2>
            <ResultPanel
              locale={locale}
              result={result.data}
              accountGiven={result.accountGiven}
              onAgain={startAgain}
            />
          </div>
        </section>
      ) : null}

      <SidebarLayout locale={locale} items={SECTIONS}>
        <section id="how" class="section" aria-labelledby="how-title">
          <SectionHeading id="how" title={t(locale, 'how.title')} lead={t(locale, 'how.lead')} />
          <ol class="steps">
            {STEPS.map((step, index) => (
              <li key={step.id} class="card step-card">
                <span class="step-number" aria-hidden="true">
                  {index + 1}
                </span>
                <Icon name={step.icon} size={26} />
                <h3>{t(locale, `how.${step.id}.title` as MessageKey)}</h3>
                <p>{t(locale, `how.${step.id}.text` as MessageKey)}</p>
              </li>
            ))}
          </ol>
          <p class="section-link">
            <a class="link-arrow" href={pagePath(locale, 'how-it-works')}>
              {t(locale, 'how.more')}
              <Icon name="arrow" size={16} />
            </a>
          </p>
        </section>

        <section id="registers" class="section" aria-labelledby="registers-title">
          <SectionHeading
            id="registers"
            title={t(locale, 'regs.title')}
            lead={t(locale, 'regs.lead')}
          />
          <RegisterList locale={locale} />
          <p class="source-line" id="live">
            <Icon name="info" size={18} />
            <span>{t(locale, 'live.statusNote')}</span>
          </p>
        </section>

        <section id="examples" class="section" aria-labelledby="examples-title">
          <SectionHeading
            id="examples"
            title={t(locale, 'examplesTeaser.title')}
            lead={t(locale, 'examplesTeaser.lead')}
          />
          <ul class="case-list">
            {TEASER_CASES.map((example) => (
              <ExampleRow key={example.id} locale={locale} example={example} />
            ))}
          </ul>
          <p class="section-link">
            <a class="link-arrow" href={pagePath(locale, 'examples')}>
              {t(locale, 'examplesTeaser.more')}
              <Icon name="arrow" size={16} />
            </a>
          </p>
        </section>

        <section id="faq" class="section" aria-labelledby="faq-title">
          <SectionHeading id="faq" title={t(locale, 'faq.title')} lead={t(locale, 'faq.lead')} />
          <Faq locale={locale} />
        </section>
      </SidebarLayout>

      <SupportCta locale={locale} />
      <NextSteps locale={locale} pages={['how-it-works', 'registers', 'sources']} />
    </>
  );
}
