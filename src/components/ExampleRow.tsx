/*
 * One example check as a row of a ruled list: a compact verdict stamp with the "Example" badge,
 * because none of the cases is a real company, then the scenario and, on the Examples page, the
 * registers it touches with the status of each.
 */
import { t, type Locale, type MessageKey } from '../lib/i18n';
import type { ExampleCase } from '../lib/examples';
import { REGISTERS } from '../lib/registers-info';
import { STATUS_CLASS, statusLabel } from './ResultPanel';
import { Stamp } from './Stamp';

export function ExampleRow({
  locale,
  example,
  registers = false,
}: {
  locale: Locale;
  example: ExampleCase;
  registers?: boolean;
}) {
  const checked = registers ? REGISTERS.filter((info) => example.findings[info.id]) : [];
  return (
    <li class="case-row">
      <div class="case-verdict">
        <Stamp locale={locale} level={example.level} compact />
        <span class="badge badge-example">{t(locale, 'stamp.exampleShort')}</span>
      </div>
      <div class="case-text">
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
      </div>
    </li>
  );
}
