/*
 * Verifirm application shell: skip link, header, the page chosen by the prerendered route,
 * footer and the reveal-on-scroll behaviour. The same tree is rendered at build time and
 * hydrated in the browser.
 */
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { useReveal } from './lib/hooks';
import { t, type Locale } from './lib/i18n';
import type { PageId } from './lib/routes';
import { Home } from './pages/Home';
import {
  Accessibility,
  Examples,
  HowItWorks,
  NotFound,
  Registers,
  Sources,
  Support,
} from './pages/Sections';

function PageBody({ locale, page }: { locale: Locale; page: PageId }) {
  if (page === 'home') return <Home locale={locale} />;
  if (page === 'how-it-works') return <HowItWorks locale={locale} />;
  if (page === 'registers') return <Registers locale={locale} />;
  if (page === 'examples') return <Examples locale={locale} />;
  if (page === 'sources') return <Sources locale={locale} />;
  if (page === 'support') return <Support locale={locale} />;
  if (page === 'accessibility') return <Accessibility locale={locale} />;
  return <NotFound locale={locale} />;
}

export function App({ locale, page }: { locale: Locale; page: PageId }) {
  useReveal();
  return (
    <div id="top" class="shell">
      <a class="skip-link" href="#main">
        {t(locale, 'nav.skip')}
      </a>
      <Header locale={locale} page={page} />
      <main id="main" tabIndex={-1}>
        <PageBody locale={locale} page={page} />
      </main>
      <Footer locale={locale} page={page} />
    </div>
  );
}
