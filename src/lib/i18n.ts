/*
 * Bilingual Polish/English translation helper for Verifirm.
 * All visible strings are read strictly from lang/pl.json and lang/en.json.
 */
import en from '../../lang/en.json';
import pl from '../../lang/pl.json';

export type Locale = 'pl' | 'en';
export type MessageKey = keyof typeof en;

export const SITE_URL = 'https://verifirm.dawidolko.pl';

const DICTIONARIES: Record<Locale, Record<MessageKey, string>> = { pl, en };

export function t(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const template = DICTIONARIES[locale][key] ?? DICTIONARIES.en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    Object.hasOwn(params, token) ? String(params[token]) : `{${token}}`,
  );
}
