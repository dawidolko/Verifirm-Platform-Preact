/*
 * Section sidebar with scroll-spy: a sticky "On this page" list on desktop and a collapsible
 * sticky bar on mobile. The current section is marked with aria-current="location".
 */
import { useState } from 'preact/hooks';
import { useScrollSpy } from '../lib/hooks';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { Icon } from './Icon';

export interface SectionItem {
  id: string;
  key: MessageKey;
}

export function SectionNav({ locale, items }: { locale: Locale; items: readonly SectionItem[] }) {
  const ids = items.map((item) => item.id);
  const active = useScrollSpy(ids);
  const [open, setOpen] = useState(false);
  const current = items.find((item) => item.id === active) ?? items[0];

  const list = (
    <ul class="toc-list">
      {items.map((item) => (
        <li key={item.id}>
          <a
            href={`#${item.id}`}
            aria-current={item.id === active ? 'location' : undefined}
            onClick={() => setOpen(false)}
          >
            {t(locale, item.key)}
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <aside class="toc" aria-label={t(locale, 'toc.title')}>
      <div class="toc-desktop">
        <p class="toc-title">{t(locale, 'toc.title')}</p>
        {list}
      </div>
      <div class="toc-mobile">
        <button
          type="button"
          class="toc-toggle"
          aria-expanded={open}
          aria-controls="toc-panel"
          onClick={() => setOpen((value) => !value)}
        >
          <span class="toc-toggle-label">{t(locale, 'toc.title')}:</span>
          <strong>{current ? t(locale, current.key) : ''}</strong>
          <Icon name="chevron" size={18} />
        </button>
        <div id="toc-panel" class="toc-panel" hidden={!open}>
          {list}
        </div>
      </div>
    </aside>
  );
}
