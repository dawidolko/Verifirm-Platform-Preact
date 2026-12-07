/*
 * Site header: brand, desktop navigation, the support pill, language link, theme toggle and an
 * accessible mobile drawer that traps focus, closes with Escape and closes when a link is
 * chosen, and ends with the support section.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { useFocusTrap } from '../lib/hooks';
import { t, type MessageKey } from '../lib/i18n';
import { pagePath, type Locale, type PageId } from '../lib/routes';
import { Icon } from './Icon';
import { MenuSupport, NavSupport } from './NavSupport';

const NAV: readonly { id: PageId; key: MessageKey }[] = [
  { id: 'how-it-works', key: 'nav.how' },
  { id: 'registers', key: 'nav.registers' },
  { id: 'examples', key: 'nav.examples' },
  { id: 'sources', key: 'nav.sources' },
  { id: 'support', key: 'nav.support' },
];

function currentTheme(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function rememberTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem('verifirm-theme', theme);
  } catch {
    return;
  }
}

export function Header({ locale, page }: { locale: Locale; page: PageId }) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const drawerRef = useRef<HTMLElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);
  const other: Locale = locale === 'pl' ? 'en' : 'pl';
  const otherPage: PageId = page === 'not-found' ? 'home' : page;

  useEffect(() => {
    setTheme(currentTheme());
  }, []);

  useFocusTrap(open, drawerRef, toggleRef, () => setOpen(false));

  useEffect(() => {
    document.body.classList.toggle('no-scroll', open);
    return () => document.body.classList.remove('no-scroll');
  }, [open]);

  function flipTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    rememberTheme(next);
    setTheme(next);
  }

  const links = (onNavigate: () => void) =>
    NAV.map((item) => (
      <li key={item.id}>
        <a
          href={pagePath(locale, item.id)}
          aria-current={page === item.id ? 'page' : undefined}
          onClick={onNavigate}
        >
          {t(locale, item.key)}
        </a>
      </li>
    ));

  return (
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href={pagePath(locale, 'home')} aria-label={t(locale, 'nav.brandHome')}>
          <img src="/favicon.svg" alt="" width="28" height="28" />
          <span>Verifirm</span>
        </a>

        <nav class="desktop-nav" aria-label={t(locale, 'nav.primaryLabel')}>
          <ul class="nav-list">{links(() => undefined)}</ul>
        </nav>

        <div class="header-tools">
          <NavSupport locale={locale} />
          <div class="toolbar" role="group" aria-label={t(locale, 'nav.settings')}>
            <a
              class="tool-btn lang-link"
              href={pagePath(other, otherPage)}
              hreflang={other}
              lang={other}
            >
              <span class="lang-code" aria-hidden="true">
                {other.toUpperCase()}
              </span>
              <span class="sr-only">{t(locale, 'nav.langSwitchLabel')}</span>
            </a>
            <button
              type="button"
              class="tool-btn icon-btn"
              id="theme-toggle"
              aria-label={t(locale, 'nav.themeToggle')}
              aria-pressed={theme === 'dark'}
              onClick={flipTheme}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
          </div>
          <button
            type="button"
            class="tool-btn icon-btn mobile-only"
            id="mobile-menu-toggle"
            ref={toggleRef}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? t(locale, 'nav.menuClose') : t(locale, 'nav.menuToggle')}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>

      <div class="drawer-backdrop" hidden={!open} onClick={() => setOpen(false)} />
      <nav
        id="mobile-nav"
        ref={drawerRef}
        class="mobile-drawer"
        aria-label={t(locale, 'nav.primaryLabel')}
        hidden={!open}
      >
        <ul class="drawer-list">
          <li>
            <a href={pagePath(locale, 'home')} onClick={() => setOpen(false)}>
              {t(locale, 'nav.verify')}
            </a>
          </li>
          {links(() => setOpen(false))}
        </ul>
        <MenuSupport locale={locale} />
      </nav>
    </header>
  );
}
