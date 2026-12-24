/**
 * The calling code and the currency of every country and territory with a code in ISO 3166-1, and of
 * XK, which banks, phone networks and browsers use for Kosovo. No names: the browser has them in
 * every language.
 */
const regions = {
  AD: "376 EUR",
  AE: "971 AED",
  AF: "93 AFN",
  AG: "1 XCD",
  AI: "1 XCD",
  AL: "355 ALL",
  AM: "374 AMD",
  AO: "244 AOA",
  AQ: "672",
  AR: "54 ARS",
  AS: "1 USD",
  AT: "43 EUR",
  AU: "61 AUD",
  AW: "297 AWG",
  AX: "358 EUR",
  AZ: "994 AZN",
  BA: "387 BAM",
  BB: "1 BBD",
  BD: "880 BDT",
  BE: "32 EUR",
  BF: "226 XOF",
  BG: "359 EUR",
  BH: "973 BHD",
  BI: "257 BIF",
  BJ: "229 XOF",
  BL: "590 EUR",
  BM: "1 BMD",
  BN: "673 BND",
  BO: "591 BOB",
  BQ: "599 USD",
  BR: "55 BRL",
  BS: "1 BSD",
  BT: "975 BTN",
  BV: "47 NOK",
  BW: "267 BWP",
  BY: "375 BYN",
  BZ: "501 BZD",
  CA: "1 CAD",
  CC: "61 AUD",
  CD: "243 CDF",
  CF: "236 XAF",
  CG: "242 XAF",
  CH: "41 CHF",
  CI: "225 XOF",
  CK: "682 NZD",
  CL: "56 CLP",
  CM: "237 XAF",
  CN: "86 CNY",
  CO: "57 COP",
  CR: "506 CRC",
  CU: "53 CUP",
  CV: "238 CVE",
  CW: "599 XCG",
  CX: "61 AUD",
  CY: "357 EUR",
  CZ: "420 CZK",
  DE: "49 EUR",
  DJ: "253 DJF",
  DK: "45 DKK",
  DM: "1 XCD",
  DO: "1 DOP",
  DZ: "213 DZD",
  EC: "593 USD",
  EE: "372 EUR",
  EG: "20 EGP",
  EH: "212 MAD",
  ER: "291 ERN",
  ES: "34 EUR",
  ET: "251 ETB",
  FI: "358 EUR",
  FJ: "679 FJD",
  FK: "500 FKP",
  FM: "691 USD",
  FO: "298 DKK",
  FR: "33 EUR",
  GA: "241 XAF",
  GB: "44 GBP",
  GD: "1 XCD",
  GE: "995 GEL",
  GF: "594 EUR",
  GG: "44 GBP",
  GH: "233 GHS",
  GI: "350 GIP",
  GL: "299 DKK",
  GM: "220 GMD",
  GN: "224 GNF",
  GP: "590 EUR",
  GQ: "240 XAF",
  GR: "30 EUR",
  GS: "500 GBP",
  GT: "502 GTQ",
  GU: "1 USD",
  GW: "245 XOF",
  GY: "592 GYD",
  HK: "852 HKD",
  HM: "672 AUD",
  HN: "504 HNL",
  HR: "385 EUR",
  HT: "509 HTG",
  HU: "36 HUF",
  ID: "62 IDR",
  IE: "353 EUR",
  IL: "972 ILS",
  IM: "44 GBP",
  IN: "91 INR",
  IO: "246 USD",
  IQ: "964 IQD",
  IR: "98 IRR",
  IS: "354 ISK",
  IT: "39 EUR",
  JE: "44 GBP",
  JM: "1 JMD",
  JO: "962 JOD",
  JP: "81 JPY",
  KE: "254 KES",
  KG: "996 KGS",
  KH: "855 KHR",
  KI: "686 AUD",
  KM: "269 KMF",
  KN: "1 XCD",
  KP: "850 KPW",
  KR: "82 KRW",
  KW: "965 KWD",
  KY: "1 KYD",
  KZ: "7 KZT",
  LA: "856 LAK",
  LB: "961 LBP",
  LC: "1 XCD",
  LI: "423 CHF",
  LK: "94 LKR",
  LR: "231 LRD",
  LS: "266 LSL",
  LT: "370 EUR",
  LU: "352 EUR",
  LV: "371 EUR",
  LY: "218 LYD",
  MA: "212 MAD",
  MC: "377 EUR",
  MD: "373 MDL",
  ME: "382 EUR",
  MF: "590 EUR",
  MG: "261 MGA",
  MH: "692 USD",
  MK: "389 MKD",
  ML: "223 XOF",
  MM: "95 MMK",
  MN: "976 MNT",
  MO: "853 MOP",
  MP: "1 USD",
  MQ: "596 EUR",
  MR: "222 MRU",
  MS: "1 XCD",
  MT: "356 EUR",
  MU: "230 MUR",
  MV: "960 MVR",
  MW: "265 MWK",
  MX: "52 MXN",
  MY: "60 MYR",
  MZ: "258 MZN",
  NA: "264 NAD",
  NC: "687 XPF",
  NE: "227 XOF",
  NF: "672 AUD",
  NG: "234 NGN",
  NI: "505 NIO",
  NL: "31 EUR",
  NO: "47 NOK",
  NP: "977 NPR",
  NR: "674 AUD",
  NU: "683 NZD",
  NZ: "64 NZD",
  OM: "968 OMR",
  PA: "507 PAB",
  PE: "51 PEN",
  PF: "689 XPF",
  PG: "675 PGK",
  PH: "63 PHP",
  PK: "92 PKR",
  PL: "48 PLN",
  PM: "508 EUR",
  PN: "64 NZD",
  PR: "1 USD",
  PS: "970 ILS",
  PT: "351 EUR",
  PW: "680 USD",
  PY: "595 PYG",
  QA: "974 QAR",
  RE: "262 EUR",
  RO: "40 RON",
  RS: "381 RSD",
  RU: "7 RUB",
  RW: "250 RWF",
  SA: "966 SAR",
  SB: "677 SBD",
  SC: "248 SCR",
  SD: "249 SDG",
  SE: "46 SEK",
  SG: "65 SGD",
  SH: "290 SHP",
  SI: "386 EUR",
  SJ: "47 NOK",
  SK: "421 EUR",
  SL: "232 SLE",
  SM: "378 EUR",
  SN: "221 XOF",
  SO: "252 SOS",
  SR: "597 SRD",
  SS: "211 SSP",
  ST: "239 STN",
  SV: "503 USD",
  SX: "1 XCG",
  SY: "963 SYP",
  SZ: "268 SZL",
  TC: "1 USD",
  TD: "235 XAF",
  TF: "262 EUR",
  TG: "228 XOF",
  TH: "66 THB",
  TJ: "992 TJS",
  TK: "690 NZD",
  TL: "670 USD",
  TM: "993 TMT",
  TN: "216 TND",
  TO: "676 TOP",
  TR: "90 TRY",
  TT: "1 TTD",
  TV: "688 AUD",
  TW: "886 TWD",
  TZ: "255 TZS",
  UA: "380 UAH",
  UG: "256 UGX",
  UM: "1 USD",
  US: "1 USD",
  UY: "598 UYU",
  UZ: "998 UZS",
  VA: "39 EUR",
  VC: "1 XCD",
  VE: "58 VES",
  VG: "1 USD",
  VI: "1 USD",
  VN: "84 VND",
  VU: "678 VUV",
  WF: "681 XPF",
  WS: "685 WST",
  XK: "383 EUR",
  YE: "967 YER",
  YT: "262 EUR",
  ZA: "27 ZAR",
  ZM: "260 ZMW",
  ZW: "263 ZWG",
} as const;

/** Two letters: "DE". */
export type CountryCode = keyof typeof regions;

type CurrencyIn<T> = T extends `${string} ${infer Currency}` ? Currency : never;

/** Three letters: "EUR". */
export type CurrencyCode = CurrencyIn<(typeof regions)[CountryCode]>;

/** All of them, by code. Put them in order of their names with `sortByName`. */
export const countryCodes: readonly CountryCode[] = /*#__PURE__*/ Object.keys(
  regions,
) as CountryCode[];

// Built in functions marked as pure, so that a bundler can leave out what an app doesn't use.
function listCurrencies(): CurrencyCode[] {
  const used = new Set(countryCodes.map(countryCurrency));
  return [...used].filter((code) => code !== null).sort();
}

function listCallingCodes() {
  const rows = Object.entries(regions).map(([code, row]) => [code, row.split(" ")[0]]);
  return Object.fromEntries(rows) as Record<CountryCode, string>;
}

/** The currencies people pay with somewhere, by code. */
export const currencyCodes: readonly CurrencyCode[] = /*#__PURE__*/ listCurrencies();

/** Each country's calling code, without the plus: "49". Countries share some, such as 1, 7 and 44. */
export const callingCodes: Readonly<Record<CountryCode, string>> = /*#__PURE__*/ listCallingCodes();

/** The currency people pay with there, or null for Antarctica, which has none. */
export function countryCurrency(code: CountryCode): CurrencyCode | null {
  return (regions[code].split(" ")[1] as CurrencyCode | undefined) ?? null;
}

// 250 names are asked for at once, and to make a DisplayNames for each would be felt.
const displayNames = new Map<string, Intl.DisplayNames>();

function nameOf(type: "region" | "currency", code: string, locale: Intl.LocalesArgument): string {
  if (typeof Intl.DisplayNames !== "function") return code;
  const key = `${type} ${String(locale)}`;
  let names = displayNames.get(key);
  if (!names) {
    names = new Intl.DisplayNames(locale as string, { type });
    displayNames.set(key, names);
  }
  try {
    return names.of(code) ?? code;
  } catch {
    // It throws for what can't be a code at all.
    return code;
  }
}

/**
 * A country's name in the language of `locale`, or the code when the browser doesn't know it. A
 * server and a browser may word it differently: hydrate with the same locale, and use codes as keys.
 */
export function countryName(code: string, locale?: Intl.LocalesArgument): string {
  return nameOf("region", code, locale);
}

/** A currency's name in the language of `locale`, or the code when the browser doesn't know it. */
export function currencyName(code: string, locale?: Intl.LocalesArgument): string {
  return nameOf("currency", code, locale);
}

/**
 * How many digits a currency has after the point by ISO 4217: 2 for EUR, 0 for JPY, 3 for KWD. Not
 * from Intl, which has none for HUF and IDR because shops there leave them out: a payment provider's
 * amount in the smallest unit would be read a hundred times too large.
 */
export function currencyDigits(code: string): number {
  if (/^(?:BIF|CLP|DJF|GNF|ISK|JPY|KMF|KRW|PYG|RWF|UGX|UYI|VND|VUV|XAF|XOF|XPF)$/i.test(code)) {
    return 0;
  }
  if (/^(?:BHD|IQD|JOD|KWD|LYD|OMR|TND)$/i.test(code)) return 3;
  return /^(?:CLF|UYW)$/i.test(code) ? 4 : 2;
}

/**
 * Country or currency codes in the order of their names, as the language sorts them. Those in `first`
 * come on top, in the order given. `names` replaces the browser's names.
 */
export function sortByName<Code extends string>(
  codes: readonly Code[],
  locale?: Intl.LocalesArgument,
  options: {
    first?: readonly Code[] | undefined;
    names?: Readonly<Partial<Record<Code, string>>> | undefined;
  } = {},
): Code[] {
  const { first = [], names = {} as Partial<Record<Code, string>> } = options;
  const compare = new Intl.Collator(locale).compare;
  const top = [...new Set(first)].filter((code) => codes.includes(code));
  const rest = codes
    .filter((code) => !top.includes(code))
    .map((code) => {
      const name = code.length === 3 ? currencyName(code, locale) : countryName(code, locale);
      return { code, name: names[code] ?? name };
    })
    .sort((a, b) => compare(a.name, b.name));
  return [...top, ...rest.map(({ code }) => code)];
}
