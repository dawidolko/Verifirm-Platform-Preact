/*
 * Site footer: page, project and source links, accessibility, GitHub, author and the language
 * switch, the support block (GitHub Sponsors and Buy Coffee), and the back-to-top and install
 * buttons. The install button stays hidden until public/pwa.js marks the page installable in
 * <html data-pwa>. Patronite is rendered only when PATRONITE_URL is configured.
 */
import { t } from '../lib/i18n';
import { pagePath, type Locale, type PageId } from '../lib/routes';
import {
  AUTHOR_URL,
  GITHUB_ISSUES_URL,
  GITHUB_REPO_URL,
  PATRONITE_URL,
  RELATED_RATEPULSE_URL,
  RELATED_ROLLCALL_URL,
} from '../lib/support';
import { Icon } from './Icon';
import { SupportIcon } from './SupportIcon';
import { SupportLinks } from './SupportLinks';

function scrollToTop(event: Event) {
  event.preventDefault();
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  document.getElementById('main')?.focus({ preventScroll: true });
}

export function Footer({ locale, page }: { locale: Locale; page: PageId }) {
  const other: Locale = locale === 'pl' ? 'en' : 'pl';
  const otherPage: PageId = page === 'not-found' ? 'home' : page;
  return (
    <footer class="site-footer">
      <div class="container footer-grid">
        <div class="footer-about">
          <p class="footer-brand">
            <img src="/favicon.svg" alt="" width="24" height="24" />
            <span>Verifirm</span>
          </p>
          <p>{t(locale, 'footer.about')}</p>
          <p class="footer-fine">{t(locale, 'footer.license')}</p>
        </div>

        <nav aria-label={t(locale, 'footer.exploreLabel')}>
          <h2 class="footer-heading">{t(locale, 'footer.explore')}</h2>
          <ul>
            <li>
              <a href={pagePath(locale, 'how-it-works')}>{t(locale, 'nav.how')}</a>
            </li>
            <li>
              <a href={pagePath(locale, 'registers')}>{t(locale, 'nav.registers')}</a>
            </li>
            <li>
              <a href={pagePath(locale, 'examples')}>{t(locale, 'nav.examples')}</a>
            </li>
            <li>
              <a href={pagePath(locale, 'sources')}>{t(locale, 'nav.sources')}</a>
            </li>
            <li>
              <a href={pagePath(locale, 'accessibility')}>{t(locale, 'nav.accessibility')}</a>
            </li>
          </ul>
        </nav>

        <nav aria-label={t(locale, 'footer.projectLabel')}>
          <h2 class="footer-heading">{t(locale, 'footer.project')}</h2>
          <ul>
            <li>
              <a href={pagePath(locale, 'support')}>{t(locale, 'nav.support')}</a>
            </li>
            {PATRONITE_URL ? (
              <li>
                <a href={PATRONITE_URL} rel="noopener noreferrer" target="_blank">
                  {t(locale, 'support.patronite')}
                </a>
              </li>
            ) : null}
            <li>
              <a href={GITHUB_REPO_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.sourceCode')}
              </a>
            </li>
            <li>
              <a href={GITHUB_ISSUES_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.report')}
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-label={t(locale, 'footer.moreLabel')}>
          <h2 class="footer-heading">{t(locale, 'footer.more')}</h2>
          <ul>
            <li>
              <a href={AUTHOR_URL} rel="noopener noreferrer" target="_blank">
                {t(locale, 'footer.author')}
              </a>
            </li>
            <li>
              <a href={RELATED_ROLLCALL_URL} rel="noopener noreferrer" target="_blank">
                Rollcall
              </a>
            </li>
            <li>
              <a href={RELATED_RATEPULSE_URL} rel="noopener noreferrer" target="_blank">
                Ratepulse
              </a>
            </li>
            <li>
              <a href={pagePath(other, otherPage)} hreflang={other} lang={other}>
                {t(locale, 'footer.language')}
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <SupportLinks locale={locale} />
      <div class="container footer-bottom">
        <p>{t(locale, 'footer.disclaimer')}</p>
        <div class="footer-actions">
          <a class="back-top" href="#top" onClick={scrollToTop}>
            <Icon name="up" size={18} />
            <span>{t(locale, 'footer.backToTop')}</span>
          </a>
          <button type="button" class="footer-btn footer-install" data-pwa-install>
            <SupportIcon name="download" size={18} />
            <span>{t(locale, 'footer.install')}</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
