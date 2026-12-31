/*
 * The verdict filter of the Examples page: a native radio group drawn as a row of choices, each
 * with its number of cases. Arrow keys, form semantics and the "selected" announcement come from
 * the browser, so no component library is needed.
 */
import type { VerdictLevel } from '../../worker/src/types';
import { t, type Locale, type MessageKey } from '../lib/i18n';

export type VerdictChoice = VerdictLevel | 'all';

export function VerdictFilter({
  locale,
  value,
  options,
  onChange,
}: {
  locale: Locale;
  value: VerdictChoice;
  options: readonly { id: VerdictChoice; count: number }[];
  onChange: (value: VerdictChoice) => void;
}) {
  return (
    <fieldset class="choices">
      <legend>{t(locale, 'filter.verdict')}</legend>
      <div class="choices-row">
        {options.map((option) => (
          <label key={option.id} class="choice">
            <input
              type="radio"
              name="verdict"
              value={option.id}
              checked={option.id === value}
              onChange={() => onChange(option.id)}
            />
            <span class="choice-face">
              {option.id === 'all'
                ? t(locale, 'filter.all')
                : t(locale, `verdict.${option.id}` as MessageKey)}
              <span class="choice-count">{option.count}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
