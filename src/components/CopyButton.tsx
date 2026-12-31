/*
 * A button that copies a text and says so: the label changes for a moment and a status line
 * tells screen readers. When the browser refuses the clipboard the button says that instead.
 */
import { useEffect, useRef, useState } from 'preact/hooks';
import { t, type Locale } from '../lib/i18n';
import { Icon } from './Icon';

type CopyState = 'idle' | 'done' | 'failed';

export function CopyButton({
  locale,
  text,
  label,
  class: className = 'btn btn-ghost',
}: {
  locale: Locale;
  text: string;
  label: string;
  class?: string;
}) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    let next: CopyState = 'done';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = 'failed';
    }
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2500);
  }

  const message =
    state === 'done'
      ? t(locale, 'copy.done')
      : state === 'failed'
        ? t(locale, 'copy.failed')
        : null;

  return (
    <>
      <button type="button" class={className} onClick={copy}>
        <Icon name={state === 'done' ? 'check' : 'copy'} size={18} />
        {message ?? label}
      </button>
      <span class="sr-only" role="status">
        {message}
      </span>
    </>
  );
}
