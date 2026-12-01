/*
 * Static facts about the five registers Verifirm reads: how each one can be reached and where
 * its official page and API documentation live. Used by the Registers and Sources pages.
 */
import type { IconName } from '../components/Icon';
import type { RegisterKey } from '../../worker/src/types';
import type { MessageKey } from './i18n';

export type Reach = 'browser' | 'worker' | 'token';

export interface RegisterInfo {
  id: RegisterKey;
  anchor: string;
  icon: IconName;
  reach: Reach;
  nameKey: MessageKey;
  shortKey: MessageKey;
  tellsKey: MessageKey;
  limitsKey: MessageKey;
  useKey: MessageKey;
  accessKey: MessageKey;
  homeUrl: string;
  docsUrl: string;
}

export const REGISTERS: readonly RegisterInfo[] = [
  {
    id: 'krs',
    anchor: 'krs',
    icon: 'building',
    reach: 'browser',
    nameKey: 'reg.krs.name',
    shortKey: 'reg.krs.short',
    tellsKey: 'reg.krs.tells',
    limitsKey: 'reg.krs.limits',
    useKey: 'reg.krs.use',
    accessKey: 'reg.krs.access',
    homeUrl: 'https://wyszukiwarka-krs.ms.gov.pl/',
    docsUrl: 'https://prs.ms.gov.pl/krs/openApi',
  },
  {
    id: 'vat_whitelist',
    anchor: 'vat',
    icon: 'bank',
    reach: 'browser',
    nameKey: 'reg.vat.name',
    shortKey: 'reg.vat.short',
    tellsKey: 'reg.vat.tells',
    limitsKey: 'reg.vat.limits',
    useKey: 'reg.vat.use',
    accessKey: 'reg.vat.access',
    homeUrl: 'https://www.podatki.gov.pl/wykaz-podatnikow-vat-wyszukiwarka',
    docsUrl: 'https://www.gov.pl/web/kas/api-wykazu-podatnikow-vat',
  },
  {
    id: 'vies',
    anchor: 'vies',
    icon: 'globe',
    reach: 'worker',
    nameKey: 'reg.vies.name',
    shortKey: 'reg.vies.short',
    tellsKey: 'reg.vies.tells',
    limitsKey: 'reg.vies.limits',
    useKey: 'reg.vies.use',
    accessKey: 'reg.vies.access',
    homeUrl: 'https://ec.europa.eu/taxation_customs/vies/',
    docsUrl: 'https://ec.europa.eu/taxation_customs/vies/#/technical-information',
  },
  {
    id: 'gleif',
    anchor: 'gleif',
    icon: 'link',
    reach: 'browser',
    nameKey: 'reg.gleif.name',
    shortKey: 'reg.gleif.short',
    tellsKey: 'reg.gleif.tells',
    limitsKey: 'reg.gleif.limits',
    useKey: 'reg.gleif.use',
    accessKey: 'reg.gleif.access',
    homeUrl: 'https://search.gleif.org/',
    docsUrl: 'https://www.gleif.org/en/lei-data/gleif-api',
  },
  {
    id: 'ceidg',
    anchor: 'ceidg',
    icon: 'id',
    reach: 'token',
    nameKey: 'reg.ceidg.name',
    shortKey: 'reg.ceidg.short',
    tellsKey: 'reg.ceidg.tells',
    limitsKey: 'reg.ceidg.limits',
    useKey: 'reg.ceidg.use',
    accessKey: 'reg.ceidg.access',
    homeUrl: 'https://aplikacja.ceidg.gov.pl/ceidg/ceidg.public.ui/search.aspx',
    docsUrl: 'https://dane.biznes.gov.pl/',
  },
];
