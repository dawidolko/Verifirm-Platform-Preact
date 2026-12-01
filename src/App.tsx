/*
 * Main Preact application for Verifirm: single search by NIP, KRS, REGON, EU VAT or LEI
 * with optional Polish bank account verification, live verdict stamp, company card,
 * change timeline, source links, bilingual PL/EN toggle, theme switcher and Support section.
 */
import { useEffect, useMemo, useState } from 'preact/hooks';
import type { LookupResponse, RegisterFinding, VerdictLevel } from '../worker/src/types';
import { parseIdentifier, parsePolishAccount } from './lib/identifiers';
import { t, type Locale, type MessageKey } from './lib/i18n';
import {
  GITHUB_REPO_URL,
  GITHUB_SPONSORS_URL,
  PATRONITE_URL,
  RELATED_RATEPULSE_URL,
  RELATED_ROLLCALL_URL,
} from './lib/support';
import * as styles from './styles/app.css';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/+$/, '') ?? '';

interface StaticSourceRow {
  id: string;
  nameKey: MessageKey;
  scopeKey: MessageKey;
  accessKey: MessageKey;
  url: string;
  needsKey?: boolean;
}

const SOURCES: readonly StaticSourceRow[] = [
  {
    id: 'krs',
    nameKey: 'source.krs',
    scopeKey: 'source.krsScope',
    accessKey: 'source.krsAccess',
    url: 'https://wyszukiwarka-krs.ms.gov.pl/',
  },
  {
    id: 'vat_whitelist',
    nameKey: 'source.vat',
    scopeKey: 'source.vatScope',
    accessKey: 'source.vatAccess',
    url: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
  },
  {
    id: 'vies',
    nameKey: 'source.vies',
    scopeKey: 'source.viesScope',
    accessKey: 'source.viesAccess',
    url: 'https://ec.europa.eu/taxation_customs/vies/',
  },
  {
    id: 'gleif',
    nameKey: 'source.gleif',
    scopeKey: 'source.gleifScope',
    accessKey: 'source.gleifAccess',
    url: 'https://search.gleif.org/',
  },
  {
    id: 'ceidg',
    nameKey: 'source.ceidg',
    scopeKey: 'source.ceidgScope',
    accessKey: 'source.ceidgAccess',
    url: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
    needsKey: true,
  },
];

function initialLocale(): Locale {
  if (typeof window === 'undefined') return 'pl';
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  if (queryLang === 'en' || queryLang === 'pl') return queryLang;
  const saved = window.localStorage.getItem('verifirm-lang');
  return saved === 'en' ? 'en' : 'pl';
}

function initialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const attr = document.documentElement.getAttribute('data-theme');
  return attr === 'dark' ? 'dark' : 'light';
}

function verdictClass(level: VerdictLevel): string {
  if (level === 'clear') return styles.verdictClear;
  if (level === 'check') return styles.verdictCheck;
  if (level === 'stop') return styles.verdictStop;
  return styles.verdictIncomplete;
}

function statusBadge(locale: Locale, status: RegisterFinding['status']) {
  if (status === 'ok') return { cls: 'badge badge-ok', label: t(locale, 'registers.statusOk') };
  if (status === 'warning')
    return { cls: 'badge badge-warn', label: t(locale, 'registers.statusWarning') };
  if (status === 'danger')
    return { cls: 'badge badge-stop', label: t(locale, 'registers.statusDanger') };
  if (status === 'not_connected')
    return { cls: 'badge badge-muted', label: t(locale, 'registers.statusNotConnected') };
  if (status === 'error')
    return { cls: 'badge badge-warn', label: t(locale, 'registers.statusError') };
  return { cls: 'badge badge-muted', label: t(locale, 'registers.statusNotFound') };
}

export function App() {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [theme, setTheme] = useState<'light' | 'dark'>(initialTheme);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [account, setAccount] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submittedOffline, setSubmittedOffline] = useState(false);
  const [result, setResult] = useState<LookupResponse | null>(null);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = `${t(locale, 'app.name')} — ${t(locale, 'app.tagline')}`;
    window.localStorage.setItem('verifirm-lang', locale);
  }, [locale]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    window.localStorage.setItem('verifirm-theme', theme);
  }, [theme]);

  const parsedId = useMemo(() => (query.trim() ? parseIdentifier(query) : null), [query]);
  const parsedAccount = useMemo(
    () => (account.trim() ? parsePolishAccount(account) : null),
    [account],
  );

  async function onSubmit(event: Event) {
    event.preventDefault();
    setApiError(null);
    setResult(null);
    if (!parsedId || !parsedId.valid) return;
    if (parsedAccount && !parsedAccount.valid) return;

    if (!API_BASE) {
      setSubmittedOffline(true);
      return;
    }

    setSubmittedOffline(false);
    setLoading(true);
    try {
      const url = new URL(`${API_BASE}/api/lookup`);
      url.searchParams.set('q', parsedId.normalized);
      if (parsedAccount) url.searchParams.set('account', parsedAccount.nrb);
      const response = await fetch(url.href);
      if (!response.ok) throw new Error(String(response.status));
      const payload = (await response.json()) as LookupResponse;
      setResult(payload);
    } catch {
      setApiError(t(locale, 'api.error'));
    } finally {
      setLoading(false);
    }
  }

  function onReset() {
    setQuery('');
    setAccount('');
    setResult(null);
    setApiError(null);
    setSubmittedOffline(false);
  }

  return (
    <div id="top" class="shell">
      <a class="skip-link" href="#main">
        {t(locale, 'nav.skip')}
      </a>

      <header class="site-header">
        <div class={styles.container}>
          <div class="header-inner">
            <a class="brand" href="#top">
              <img src="/favicon.svg" alt="" width={24} height={24} />
              <span>{t(locale, 'app.name')}</span>
            </a>

            <nav class="desktop-nav" aria-label={t(locale, 'nav.primaryLabel')}>
              <ul class="nav-list">
                <li>
                  <a href="#verify">{t(locale, 'nav.search')}</a>
                </li>
                <li>
                  <a href="#registers">{t(locale, 'nav.sources')}</a>
                </li>
                <li>
                  <a href="#support">{t(locale, 'nav.support')}</a>
                </li>
              </ul>
            </nav>

            <div class="controls">
              <button
                id="mobile-menu-toggle"
                type="button"
                class="btn-secondary mobile-menu-btn"
                aria-expanded={mobileOpen}
                aria-controls="mobile-nav"
                onClick={() => setMobileOpen((prev) => !prev)}
              >
                {t(locale, 'nav.menuToggle')}
              </button>
              <button
                id="lang-toggle"
                type="button"
                class="btn-secondary"
                onClick={() => setLocale(locale === 'pl' ? 'en' : 'pl')}
              >
                {t(locale, 'nav.langSwitch')}
              </button>
              <button
                id="theme-toggle"
                type="button"
                class="btn-secondary"
                aria-label={t(locale, 'nav.themeToggle')}
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              >
                {theme === 'dark' ? t(locale, 'nav.themeLight') : t(locale, 'nav.themeDark')}
              </button>
            </div>
          </div>

          <nav
            id="mobile-nav"
            class={`mobile-drawer${mobileOpen ? ' open' : ''}`}
            aria-label={t(locale, 'nav.primaryLabel')}
          >
            <ul class="nav-list">
              <li>
                <a href="#verify" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.search')}
                </a>
              </li>
              <li>
                <a href="#registers" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.sources')}
                </a>
              </li>
              <li>
                <a href="#support" onClick={() => setMobileOpen(false)}>
                  {t(locale, 'nav.support')}
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <div class={`${styles.container} page-grid`}>
        <aside class="page-sidebar" aria-label={t(locale, 'sidebar.title')}>
          <p class="sidebar-heading">{t(locale, 'sidebar.title')}</p>
          <ul class="sidebar-links">
            <li>
              <a href="#verify">{t(locale, 'nav.search')}</a>
            </li>
            <li>
              <a href="#registers">{t(locale, 'nav.sources')}</a>
            </li>
            <li>
              <a href="#privacy">{t(locale, 'sidebar.privacy')}</a>
            </li>
            <li>
              <a href="#support">{t(locale, 'nav.support')}</a>
            </li>
          </ul>
        </aside>

        <main id="main">
          <section class="section">
            <p class="eyebrow">{t(locale, 'hero.eyebrow')}</p>
            <h1>{t(locale, 'hero.title')}</h1>
            <p class="lead">{t(locale, 'hero.lead')}</p>
          </section>

          <section id="verify" class="section card" aria-labelledby="form-heading">
            <h2 id="form-heading">{t(locale, 'form.title')}</h2>
            <form onSubmit={onSubmit} noValidate>
              <div class="form-grid">
                <div class="field">
                  <label for="company-id">{t(locale, 'form.identifierLabel')}</label>
                  <input
                    id="company-id"
                    name="q"
                    type="text"
                    value={query}
                    placeholder={t(locale, 'form.identifierPlaceholder')}
                    aria-describedby="company-id-hint"
                    autocomplete="off"
                    onInput={(event) => {
                      setQuery((event.currentTarget as HTMLInputElement).value);
                      setSubmittedOffline(false);
                    }}
                  />
                  <p id="company-id-hint" class="hint">
                    {t(locale, 'form.identifierHint')}
                  </p>
                </div>

                <div class="field">
                  <label for="bank-account">{t(locale, 'form.accountLabel')}</label>
                  <input
                    id="bank-account"
                    name="account"
                    type="text"
                    value={account}
                    placeholder={t(locale, 'form.accountPlaceholder')}
                    aria-describedby="bank-account-hint"
                    autocomplete="off"
                    onInput={(event) => {
                      setAccount((event.currentTarget as HTMLInputElement).value);
                      setSubmittedOffline(false);
                    }}
                  />
                  <p id="bank-account-hint" class="hint">
                    {t(locale, 'form.accountHint')}
                  </p>
                </div>
              </div>

              {parsedId && (
                <div class="status-line" aria-live="polite">
                  <span>
                    {t(locale, 'validation.detected', {
                      kind: t(locale, `kind.${parsedId.kind}` as MessageKey),
                      value: parsedId.normalized,
                    })}
                  </span>
                  <span class={parsedId.valid ? 'badge badge-ok' : 'badge badge-stop'}>
                    {parsedId.valid
                      ? t(locale, 'validation.validChecksum')
                      : t(locale, 'validation.invalidChecksum')}
                  </span>
                </div>
              )}

              {parsedAccount && (
                <div class="status-line" aria-live="polite">
                  <span class={parsedAccount.valid ? 'badge badge-ok' : 'badge badge-stop'}>
                    {parsedAccount.valid
                      ? t(locale, 'validation.accountValid')
                      : t(locale, 'validation.accountInvalid')}
                  </span>
                </div>
              )}

              <div class="controls">
                <button
                  type="submit"
                  class="btn"
                  disabled={
                    loading || !parsedId?.valid || Boolean(parsedAccount && !parsedAccount.valid)
                  }
                >
                  {loading ? t(locale, 'form.checking') : t(locale, 'form.submit')}
                </button>
                <button type="button" class="btn-secondary" onClick={onReset}>
                  {t(locale, 'form.reset')}
                </button>
              </div>
            </form>
          </section>

          {submittedOffline && (
            <section class="section" aria-live="polite">
              <div class={styles.verdictIncomplete}>
                <h2 style="margin-bottom: 0.35rem;">{t(locale, 'api.notConnectedTitle')}</h2>
                <p style="margin: 0;">{t(locale, 'api.notConnectedBody')}</p>
              </div>
            </section>
          )}

          {apiError && (
            <section class="section" role="alert">
              <div class={styles.verdictCheck}>
                <p style="margin: 0;">{apiError}</p>
              </div>
            </section>
          )}

          {result && (
            <section class="section" aria-live="polite">
              <div class={verdictClass(result.verdict)}>
                <h2 style="margin-bottom: 0.3rem;">
                  {t(locale, `verdict.${result.verdict}` as MessageKey)}
                </h2>
                <p style="margin: 0;">{t(locale, `verdict.${result.verdict}Sub` as MessageKey)}</p>
              </div>

              <div class="card" style="margin-bottom: 1.25rem;">
                <h2>{t(locale, 'card.title')}</h2>
                <dl class="meta-list">
                  {result.company.name && (
                    <div>
                      <dt>{t(locale, 'card.name')}</dt>
                      <dd>{result.company.name}</dd>
                    </div>
                  )}
                  {result.company.legalForm && (
                    <div>
                      <dt>{t(locale, 'card.legalForm')}</dt>
                      <dd>{result.company.legalForm}</dd>
                    </div>
                  )}
                  {result.company.vatStatus && (
                    <div>
                      <dt>{t(locale, 'card.vatStatus')}</dt>
                      <dd>{result.company.vatStatus}</dd>
                    </div>
                  )}
                  {result.company.address && (
                    <div>
                      <dt>{t(locale, 'card.address')}</dt>
                      <dd>{result.company.address}</dd>
                    </div>
                  )}
                  <div>
                    <dt>{t(locale, 'card.bankAccount')}</dt>
                    <dd>
                      {result.company.bankAccountVerified === true
                        ? t(locale, 'card.bankYes')
                        : result.company.bankAccountVerified === false
                          ? t(locale, 'card.bankNo')
                          : t(locale, 'card.bankUnchecked')}
                    </dd>
                  </div>
                </dl>
                <p class="hint" style="margin-top: 0.9rem;">
                  {t(locale, 'card.checkedAt', { date: result.checkedAt })}
                </p>
              </div>

              <div class="card">
                <h2>{t(locale, 'timeline.title')}</h2>
                {result.timeline.length > 0 ? (
                  <ul>
                    {result.timeline.map((ev) => (
                      <li key={`${ev.source}-${ev.date}-${ev.label}`}>
                        <strong>{ev.date}</strong> — {ev.label} ({ev.source})
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p class="muted" style="margin: 0;">
                    {t(locale, 'timeline.empty')}
                  </p>
                )}
              </div>
            </section>
          )}

          <section id="registers" class="section" aria-labelledby="registers-heading">
            <h2 id="registers-heading">{t(locale, 'registers.title')}</h2>
            <p class="muted">{t(locale, 'registers.subtitle')}</p>
            <div class="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t(locale, 'registers.colSource')}</th>
                    <th scope="col">{t(locale, 'registers.colScope')}</th>
                    <th scope="col">{t(locale, 'registers.colAccess')}</th>
                    <th scope="col">{t(locale, 'registers.colStatus')}</th>
                    <th scope="col">{t(locale, 'registers.colLink')}</th>
                  </tr>
                </thead>
                <tbody>
                  {SOURCES.map((row) => {
                    const live = result?.registers.find((item) => item.source === row.id);
                    const badge = live
                      ? statusBadge(locale, live.status)
                      : {
                          cls: 'badge badge-muted',
                          label: API_BASE
                            ? t(locale, 'registers.statusReady')
                            : t(locale, 'registers.statusNotConnected'),
                        };
                    return (
                      <tr key={row.id}>
                        <td>{t(locale, row.nameKey)}</td>
                        <td>{t(locale, row.scopeKey)}</td>
                        <td>{t(locale, row.accessKey)}</td>
                        <td>
                          <span class={badge.cls}>{badge.label}</span>
                        </td>
                        <td>
                          <a
                            href={live?.sourceUrl ?? row.url}
                            rel="noopener noreferrer"
                            target="_blank"
                          >
                            {t(locale, 'registers.open')} ↗
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section id="privacy" class="section notice-box" aria-labelledby="privacy-heading">
            <h2 id="privacy-heading">{t(locale, 'privacy.title')}</h2>
            <p style="margin: 0;">{t(locale, 'privacy.body')}</p>
          </section>

          <section id="support" class="section card" aria-labelledby="support-heading">
            <h2 id="support-heading">{t(locale, 'support.title')}</h2>
            <p class="muted">{t(locale, 'support.body')}</p>
            <div class="controls">
              <a class="btn" href={GITHUB_SPONSORS_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'support.githubSponsors')}
              </a>
              {PATRONITE_URL && (
                <a
                  class="btn-secondary"
                  href={PATRONITE_URL}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t(locale, 'support.patronite')}
                </a>
              )}
            </div>
          </section>
        </main>
      </div>

      <footer class="site-footer">
        <div class={`${styles.container} footer-inner`}>
          <div>
            <p style="margin: 0 0 0.35rem;">{t(locale, 'footer.license')}</p>
            <p style="margin: 0;">
              {t(locale, 'footer.related')}{' '}
              <a href={RELATED_ROLLCALL_URL} rel="noopener noreferrer" target="_blank">
                Rollcall
              </a>{' '}
              ·{' '}
              <a href={RELATED_RATEPULSE_URL} rel="noopener noreferrer" target="_blank">
                Ratepulse
              </a>
            </p>
          </div>
          <ul class="footer-links">
            <li>
              <a href={GITHUB_SPONSORS_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.sponsors')}
              </a>
            </li>
            {PATRONITE_URL && (
              <li>
                <a href={PATRONITE_URL} rel="noopener noreferrer" target="_blank">
                  {t(locale, 'support.patronite')}
                </a>
              </li>
            )}
            <li>
              <a href={GITHUB_REPO_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.sourceCode')}
              </a>
            </li>
            <li>
              <a class="btn-secondary" href="#top">
                ↑ {t(locale, 'footer.backToTop')}
              </a>
            </li>
          </ul>
        </div>
      </footer>
    </div>
  );
}
