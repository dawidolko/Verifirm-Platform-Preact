/*
 * Verdict stamp: the signature element of Verifirm. Colour is never the only signal; every
 * level has its own icon and a word. The compact form drops the explanation line for cards.
 */
import { t, type Locale, type MessageKey } from '../lib/i18n';
import type { VerdictLevel } from '../../worker/src/types';
import { Icon, type IconName } from './Icon';

const ICONS: Record<VerdictLevel, IconName> = {
  clear: 'shield',
  check: 'alert',
  stop: 'stop',
  incomplete: 'info',
};

export function Stamp({
  locale,
  level,
  example = false,
  animate = false,
  compact = false,
}: {
  locale: Locale;
  level: VerdictLevel;
  example?: boolean;
  animate?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      class={`stamp stamp-${level}${animate ? ' stamp-animate' : ''}${compact ? ' stamp-compact' : ''}`}
    >
      <span class="stamp-icon">
        <Icon name={ICONS[level]} size={30} />
      </span>
      <span class="stamp-text">
        <strong class="stamp-title">{t(locale, `verdict.${level}` as MessageKey)}</strong>
        {compact ? null : (
          <span class="stamp-sub">{t(locale, `verdict.${level}Sub` as MessageKey)}</span>
        )}
        {example ? <span class="stamp-example">{t(locale, 'stamp.example')}</span> : null}
      </span>
    </div>
  );
}
