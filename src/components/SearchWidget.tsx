/*
 * The search widget: one field for NIP, KRS, REGON, EU VAT or LEI, an optional bank account and
 * the lookup call. A field counts the characters while the number is typed and turns to an error
 * only when the number is complete or the reader moves on. The check button always works: with a
 * wrong number it names the reason at the field and moves the focus there, and asks no register.
 * Without the optional Worker the widget says plainly that the browser asks the registers itself.
 * The controls are native elements, so no component library is loaded for them.
 */
import { useMemo, useRef, useState } from 'preact/hooks';
import {
  accountIsComparable,
  accountStatus,
  identifierStatus,
  type AccountStatus,
  type IdentifierStatus,
} from '../lib/field-status';
import { isWorkerConnected } from '../lib/lookup';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { Icon, type IconName } from './Icon';

const SAMPLE_NIP = '5260250995';
const SAMPLE_ACCOUNT = 'PL58103015080000000503131332';

export interface WidgetState {
  query: string;
  account: string;
  loading: boolean;
  error: string | null;
}

interface Props {
  locale: Locale;
  state: WidgetState;
  onChange: (patch: Partial<WidgetState>) => void;
  onSubmit: () => void;
}

interface FieldMessage {
  tone: 'ok' | 'stop';
  text: string;
  detail?: string;
}

function identifierHint(locale: Locale, status: IdentifierStatus): string {
  if (status.state !== 'typing' || status.count === 0) return t(locale, 'form.identifierHint');
  const key: MessageKey = status.digitsOnly ? 'validation.typingDigits' : 'validation.typingCode';
  return t(locale, key, { count: status.count });
}

function identifierMessage(locale: Locale, status: IdentifierStatus): FieldMessage | null {
  if (status.state === 'valid' && status.parsed) {
    return {
      tone: 'ok',
      text: t(locale, status.hasChecksum ? 'validation.validChecksum' : 'validation.validFormat'),
      detail: t(locale, 'validation.detected', {
        kind: t(locale, `kind.${status.parsed.kind}` as MessageKey),
        value: status.parsed.normalized,
      }),
    };
  }
  if (status.state === 'checksum')
    return { tone: 'stop', text: t(locale, 'validation.invalidChecksum') };
  if (status.state === 'length')
    return { tone: 'stop', text: t(locale, 'validation.invalidLength') };
  return null;
}

function accountMessage(locale: Locale, status: AccountStatus): FieldMessage | null {
  if (status.state === 'valid') return { tone: 'ok', text: t(locale, 'validation.accountValid') };
  if (status.state === 'checksum')
    return { tone: 'stop', text: t(locale, 'validation.accountInvalid') };
  if (status.state === 'length')
    return { tone: 'stop', text: t(locale, 'validation.accountLength', { count: status.count }) };
  return null;
}

function Field({
  id,
  name,
  icon,
  label,
  placeholder,
  value,
  hint,
  message,
  required = false,
  clearLabel,
  inputRef,
  onInput,
  onSettle,
}: {
  id: string;
  name: string;
  icon: IconName;
  label: string;
  placeholder: string;
  value: string;
  hint: string;
  message: FieldMessage | null;
  required?: boolean;
  clearLabel: string;
  inputRef: { current: HTMLInputElement | null };
  onInput: (value: string) => void;
  onSettle: () => void;
}) {
  const wrong = message?.tone === 'stop';
  return (
    <div class="field">
      <label for={id}>{label}</label>
      <div class={`input-row${wrong ? ' is-wrong' : ''}`}>
        <Icon name={icon} />
        <input
          id={id}
          name={name}
          ref={inputRef}
          type="text"
          inputMode="text"
          maxLength={40}
          value={value}
          placeholder={placeholder}
          required={required}
          aria-invalid={wrong || undefined}
          aria-describedby={`${id}-hint ${id}-status`}
          autocomplete="off"
          autocapitalize="characters"
          spellcheck={false}
          onInput={(event) => onInput((event.currentTarget as HTMLInputElement).value)}
          onBlur={() => {
            if (value.trim()) onSettle();
          }}
        />
        {value ? (
          <button
            type="button"
            class="field-clear"
            aria-label={clearLabel}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              onInput('');
              inputRef.current?.focus();
            }}
          >
            <Icon name="close" size={18} />
          </button>
        ) : null}
      </div>
      <p id={`${id}-hint`} class="hint" hidden={message !== null}>
        {hint}
      </p>
      <p id={`${id}-status`} class="status-line" aria-live="polite">
        {message ? (
          <>
            <span class={`field-note field-note-${message.tone}`}>
              <Icon name={wrong ? 'alert' : 'check'} size={18} />
              {message.text}
            </span>
            {message.detail ? <span class="detected">{message.detail}</span> : null}
          </>
        ) : null}
      </p>
    </div>
  );
}

export function SearchWidget({ locale, state, onChange, onSubmit }: Props) {
  const [settled, setSettled] = useState({ query: false, account: false });
  const [asked, setAsked] = useState(false);
  const queryRef = useRef<HTMLInputElement | null>(null);
  const accountRef = useRef<HTMLInputElement | null>(null);
  const query = useMemo(
    () => identifierStatus(state.query, settled.query),
    [state.query, settled.query],
  );
  const account = useMemo(
    () => accountStatus(state.account, settled.account),
    [state.account, settled.account],
  );
  const connected = isWorkerConnected();
  const comparable = account.state === 'empty' || accountIsComparable(query.parsed);
  const queryMessage: FieldMessage | null =
    asked && query.state === 'empty'
      ? { tone: 'stop', text: t(locale, 'validation.required') }
      : identifierMessage(locale, query);

  function submit() {
    if (state.loading) return;
    setSettled({ query: true, account: true });
    setAsked(true);
    if (query.state !== 'valid') {
      queryRef.current?.focus();
      return;
    }
    if (account.state !== 'empty' && account.state !== 'valid') {
      accountRef.current?.focus();
      return;
    }
    onSubmit();
  }

  return (
    <form
      class="widget"
      id="verify"
      noValidate
      aria-labelledby="widget-title"
      aria-busy={state.loading}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div class="widget-head">
        <h2 id="widget-title">{t(locale, 'widget.title')}</h2>
        <span class="api-pill api-on">
          <span class="dot" aria-hidden="true" />
          {connected ? t(locale, 'api.connected') : t(locale, 'api.direct')}
        </span>
      </div>

      <Field
        id="company-id"
        name="q"
        icon="search"
        label={t(locale, 'form.identifierLabel')}
        placeholder={t(locale, 'form.identifierPlaceholder')}
        value={state.query}
        hint={identifierHint(locale, query)}
        message={queryMessage}
        required
        clearLabel={t(locale, 'form.clearIdentifier')}
        inputRef={queryRef}
        onInput={(value) => {
          setSettled((current) => ({ ...current, query: false }));
          setAsked(false);
          onChange({ query: value, error: null });
        }}
        onSettle={() => setSettled((current) => ({ ...current, query: true }))}
      />

      <Field
        id="bank-account"
        name="account"
        icon="bank"
        label={t(locale, 'form.accountLabel')}
        placeholder={t(locale, 'form.accountPlaceholder')}
        value={state.account}
        hint={
          account.state === 'typing'
            ? t(locale, 'validation.typingAccount', { count: account.count })
            : t(locale, 'form.accountHint')
        }
        message={accountMessage(locale, account)}
        clearLabel={t(locale, 'form.clearAccount')}
        inputRef={accountRef}
        onInput={(value) => {
          setSettled((current) => ({ ...current, account: false }));
          onChange({ account: value, error: null });
        }}
        onSettle={() => setSettled((current) => ({ ...current, account: true }))}
      />
      {comparable ? null : (
        <p class="field-aside" role="status">
          {t(locale, 'form.accountNotCompared')}
        </p>
      )}

      <div class="widget-actions">
        <button type="submit" class="btn btn-primary" aria-disabled={state.loading || undefined}>
          {state.loading ? t(locale, 'form.checking') : t(locale, 'form.submit')}
        </button>
        <button
          type="button"
          class="btn btn-ghost"
          onClick={() => {
            setSettled({ query: true, account: true });
            onChange({ query: SAMPLE_NIP, account: SAMPLE_ACCOUNT, error: null });
          }}
        >
          {t(locale, 'form.tryExample')}
        </button>
      </div>
      <p class="sr-only" role="status">
        {state.loading ? t(locale, 'form.checking') : null}
      </p>

      {state.error ? (
        <p class="form-error" role="alert">
          {state.error}
        </p>
      ) : null}

      {!connected ? (
        <p class="widget-note">
          <Icon name="info" size={18} />
          <span>
            <strong>{t(locale, 'api.directTitle')}.</strong> {t(locale, 'api.directBody')}
          </span>
        </p>
      ) : null}
    </form>
  );
}
