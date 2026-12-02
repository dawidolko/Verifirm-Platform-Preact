/*
 * Home page: hero with the search widget, result panel, how a check works, what each register
 * tells you (a card rail), live data status, a rail of example checks, FAQ and the support
 * call to action.
 */
import { useRef, useState } from 'preact/hooks';
import type { LookupResponse } from '../../worker/src/types';
import {
  Faq,
  NextSteps,
  Reveal,
  SectionHeading,
  SidebarLayout,
  SnapshotCard,
  SourceStatus,
  SupportCta,
  RegisterCard,
} from '../components/Blocks';
import { Carousel } from '../components/Carousel';
import { ExampleCard } from '../components/ExampleCard';
import { Hero } from '../components/Hero';
import { Icon, type IconName } from '../components/Icon';
import { ResultPanel } from '../components/ResultPanel';
import { SearchWidget, type WidgetState } from '../components/SearchWidget';
import { EXAMPLE_CASES } from '../lib/examples';
import { LookupError, runLookup } from '../lib/lookup';
import { REGISTERS } from '../lib/registers-info';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { pagePath } from '../lib/routes';
import type { SectionItem } from '../components/SectionNav';

const SECTIONS: readonly SectionItem[] = [
  { id: 'how', key: 'sections.how' },
  { id: 'registers', key: 'sections.registers' },
  { id: 'live', key: 'sections.live' },
  { id: 'examples', key: 'sections.examples' },
  { id: 'faq', key: 'sections.faq' },
];

const STEPS: readonly { id: string; icon: IconName }[] = [
  { id: 'enter', icon: 'search' },
  { id: 'ask', icon: 'building' },
  { id: 'decide', icon: 'shield' },
];

export function Home({ locale }: { locale: Locale }) {
  const [state, setState] = useState<WidgetState>({
    query: '',
    account: '',
    loading: false,
    error: null,
  });
  const [result, setResult] = useState<LookupResponse | null>(null);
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
      setResult(payload);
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
            <ResultPanel locale={locale} result={result} />
          </div>
        </section>
      ) : null}

      <SidebarLayout locale={locale} items={SECTIONS}>
        <section id="how" class="section" aria-labelledby="how-title">
          <SectionHeading id="how" title={t(locale, 'how.title')} lead={t(locale, 'how.lead')} />
          <ol class="steps">
            {STEPS.map((step, index) => (
              <li key={step.id}>
                <Reveal delay={index} class="card step-card">
                  <span class="step-number" aria-hidden="true">
                    {index + 1}
                  </span>
                  <Icon name={step.icon} size={26} />
                  <h3>{t(locale, `how.${step.id}.title` as MessageKey)}</h3>
                  <p>{t(locale, `how.${step.id}.text` as MessageKey)}</p>
                </Reveal>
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
          <Carousel locale={locale} label={t(locale, 'regs.cardsLabel')}>
            {REGISTERS.map((info) => (
              <li key={info.id}>
                <RegisterCard locale={locale} info={info} />
              </li>
            ))}
          </Carousel>
        </section>

        <section id="live" class="section" aria-labelledby="live-title">
          <SectionHeading id="live" title={t(locale, 'live.title')} lead={t(locale, 'live.lead')} />
          <div class="two-col">
            <Reveal>
              <SnapshotCard locale={locale} />
            </Reveal>
            <Reveal delay={1}>
              <SourceStatus locale={locale} />
            </Reveal>
          </div>
        </section>

        <section id="examples" class="section" aria-labelledby="examples-title">
          <SectionHeading
            id="examples"
            title={t(locale, 'examplesTeaser.title')}
            lead={t(locale, 'examplesTeaser.lead')}
          />
          <Carousel locale={locale} label={t(locale, 'examplesTeaser.cardsLabel')} wide>
            {EXAMPLE_CASES.map((example) => (
              <li key={example.id}>
                <ExampleCard locale={locale} example={example} />
              </li>
            ))}
          </Carousel>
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
