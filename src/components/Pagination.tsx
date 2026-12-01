/*
 * Accessible pagination: page size choice, previous and next, numbered pages and a
 * "showing x-y of n" summary. State lives in the URL query so every page is linkable.
 */
import { t, type Locale } from '../lib/i18n';

export const PAGE_SIZES: readonly number[] = [5, 10, 25];

interface Props {
  locale: Locale;
  total: number;
  page: number;
  size: number;
  onChange: (page: number, size: number) => void;
}

function pageWindow(current: number, last: number): (number | 'gap')[] {
  const pages = new Set<number>([1, last, current - 1, current, current + 1]);
  const sorted = Array.from(pages)
    .filter((value) => value >= 1 && value <= last)
    .sort((a, b) => a - b);
  const result: (number | 'gap')[] = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) result.push('gap');
    result.push(value);
  });
  return result;
}

export function Pagination({ locale, total, page, size, onChange }: Props) {
  const last = Math.max(1, Math.ceil(total / size));
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(total, page * size);

  return (
    <div class="pagination">
      <p class="pagination-summary" aria-live="polite">
        {t(locale, 'pagination.showing', { from, to, total })}
      </p>
      <div class="pagination-size">
        <label for="page-size">{t(locale, 'pagination.perPage')}</label>
        <select
          id="page-size"
          value={String(size)}
          onChange={(event) =>
            onChange(1, Number((event.currentTarget as HTMLSelectElement).value))
          }
        >
          {PAGE_SIZES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      </div>
      <nav aria-label={t(locale, 'pagination.label')}>
        <ul class="pagination-list">
          <li>
            <button
              type="button"
              class="page-btn"
              disabled={page <= 1}
              onClick={() => onChange(page - 1, size)}
            >
              {t(locale, 'pagination.previous')}
            </button>
          </li>
          {pageWindow(page, last).map((item, index) =>
            item === 'gap' ? (
              <li key={`gap-${index}`} class="page-gap" aria-hidden="true">
                …
              </li>
            ) : (
              <li key={item}>
                <button
                  type="button"
                  class="page-btn"
                  aria-current={item === page ? 'page' : undefined}
                  aria-label={t(locale, 'pagination.goTo', { page: item })}
                  onClick={() => onChange(item, size)}
                >
                  {item}
                </button>
              </li>
            ),
          )}
          <li>
            <button
              type="button"
              class="page-btn"
              disabled={page >= last}
              onClick={() => onChange(page + 1, size)}
            >
              {t(locale, 'pagination.next')}
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
