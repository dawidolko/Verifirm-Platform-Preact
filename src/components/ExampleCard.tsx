/*
 * One example check: a compact verdict stamp, the scenario and the registers it touches,
 * each with its own coloured status. Used in the home rail and on the Examples page; every
 * card carries the "Example" badge because none of them is a real company.
 */
import { t, type Locale, type MessageKey } from '../lib/i18n';
import type { ExampleCase } from '../lib/examples';
import { REGISTERS } from '../lib/registers-info';
import { STATUS_CLASS, statusLabel } from './ResultPanel';
import { Stamp } from './Stamp';

export function ExampleCard({ locale, example }: { locale: Locale; example: ExampleCase }) {
  const checked = REGISTERS.filter((info) => example.findings[info.id]);
  return (
    <article class={`card case-card case-${example.level}`}>
      <div class="case-head">
        <Stamp locale={locale} level={example.level} compact />
        <span class="badge badge-example">{t(locale, 'stamp.exampleShort')}</span>
      </div>
      <h3>{t(locale, `example.${example.id}.title` as MessageKey)}</h3>
      <p>{t(locale, `example.${example.id}.text` as MessageKey)}</p>
      {checked.length > 0 ? (
        <ul class="case-registers" aria-label={t(locale, 'examplesPage.registersChecked')}>
          {checked.map((info) => {
            const status = example.findings[info.id];
            return status ? (
              <li key={info.id}>
                <span class="case-register">{t(locale, info.nameKey).split(' (')[0]}</span>
                <span class={`badge ${STATUS_CLASS[status]}`}>{statusLabel(locale, status)}</span>
              </li>
            ) : null;
          })}
        </ul>
      ) : null}
    </article>
  );
}
