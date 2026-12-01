/*
 * The search widget: one field for NIP, KRS, REGON, EU VAT or LEI with live checksum feedback,
 * an optional bank account field, example chips and the lookup call. The "API not connected
 * yet" state is shown whenever no Worker URL is configured.
 */
import { useMemo } from 'preact/hooks';
import { parseIdentifier, parsePolishAccount } from '../lib/identifiers';
import { isWorkerConnected } from '../lib/lookup';
import { t, type Locale, type MessageKey } from '../lib/i18n';
import { Icon } from './Icon';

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

export function SearchWidget({ locale, state, onChange, onSubmit }: Props) {
  const parsed = useMemo(
    () => (state.query.trim() ? parseIdentifier(state.query) : null),
    [state.query],
  );
  const account = useMemo(
    () => (state.account.trim() ? parsePolishAccount(state.account) : null),
    [state.account],
  );
  const canSubmit = Boolean(parsed?.valid) && !(account && !account.valid) && !state.loading;
  const connected = isWorkerConnected();

  return (
    <form
      class="widget"
      id="verify"
      noValidate
      aria-labelledby="widget-title"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) onSubmit();
      }}
    >
      <div class="widget-head">
        <h2 id="widget-title">{t(locale, 'widget.title')}</h2>
        <span class={`api-pill ${connected ? 'api-on' : 'api-off'}`}>
          <span class="dot" aria-hidden="true" />
          {connected ? t(locale, 'api.connected') : t(locale, 'api.notConnected')}
        </span>
      </div>

      <div class="field">
        <label for="company-id">{t(locale, 'form.identifierLabel')}</label>
        <div class="input-row">
          <Icon name="search" />
          <input
            id="company-id"
            name="q"
            type="text"
            inputMode="text"
            maxLength={40}
            value={state.query}
            placeholder={t(locale, 'form.identifierPlaceholder')}
            aria-describedby="company-id-hint company-id-status"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck={false}
            onInput={(event) =>
              onChange({ query: (event.currentTarget as HTMLInputElement).value, error: null })
            }
          />
        </div>
        <p id="company-id-hint" class="hint">
          {t(locale, 'form.identifierHint')}
        </p>
        <p id="company-id-status" class="status-line" aria-live="polite">
          {parsed ? (
            <>
              <span class={parsed.valid ? 'badge badge-ok' : 'badge badge-stop'}>
                {parsed.valid
                  ? t(locale, 'validation.validChecksum')
                  : t(locale, 'validation.invalidChecksum')}
              </span>
              <span class="detected">
                {t(locale, 'validation.detected', {
                  kind: t(locale, `kind.${parsed.kind}` as MessageKey),
                  value: parsed.normalized,
                })}
              </span>
            </>
          ) : null}
        </p>
      </div>

      <div class="field">
        <label for="bank-account">{t(locale, 'form.accountLabel')}</label>
        <div class="input-row">
          <Icon name="bank" />
          <input
            id="bank-account"
            name="account"
            type="text"
            maxLength={40}
            value={state.account}
            placeholder={t(locale, 'form.accountPlaceholder')}
            aria-describedby="bank-account-hint bank-account-status"
            autocomplete="off"
            spellcheck={false}
            onInput={(event) =>
              onChange({ account: (event.currentTarget as HTMLInputElement).value, error: null })
            }
          />
        </div>
        <p id="bank-account-hint" class="hint">
          {t(locale, 'form.accountHint')}
        </p>
        <p id="bank-account-status" class="status-line" aria-live="polite">
          {account ? (
            <span class={account.valid ? 'badge badge-ok' : 'badge badge-stop'}>
              {account.valid
                ? t(locale, 'validation.accountValid')
                : t(locale, 'validation.accountInvalid')}
            </span>
          ) : null}
        </p>
      </div>

      <div class="widget-actions">
        <button type="submit" class="btn btn-primary" disabled={!canSubmit}>
          {state.loading ? t(locale, 'form.checking') : t(locale, 'form.submit')}
        </button>
        <button
          type="button"
          class="btn btn-ghost"
          onClick={() => onChange({ query: SAMPLE_NIP, account: SAMPLE_ACCOUNT, error: null })}
        >
          {t(locale, 'form.tryExample')}
        </button>
        <button
          type="button"
          class="btn btn-ghost"
          onClick={() => onChange({ query: '', account: '', error: null })}
        >
          {t(locale, 'form.reset')}
        </button>
      </div>

      {state.error ? (
        <p class="form-error" role="alert">
          {state.error}
        </p>
      ) : null}

      {!connected ? (
        <p class="widget-note">
          <Icon name="info" size={18} />
          <span>
            <strong>{t(locale, 'api.notConnectedTitle')}.</strong>{' '}
            {t(locale, 'api.notConnectedBody')}
          </span>
        </p>
      ) : null}
    </form>
  );
}
