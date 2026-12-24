import {
  addDays,
  type DateRange,
  daysBetween,
  isPlainDate,
  localeOf,
  type PlainDate,
  type PlainDateTime,
  type PlainMonth,
  type PlainTime,
  parseTime,
  weekStartOf,
} from "./date-utils.js";

type Locale = Intl.LocalesArgument;

/** A clock that counts to 12 twice a day, or to 23. */
export type HourCycle = 12 | 24;

/** What a date field ends with. */
export type DateGranularity = "month" | "day" | "hour" | "minute" | "second";

/** A part of a date that a person fills in. */
export type DateFieldPart = "year" | "month" | "day" | "hour" | "minute" | "second" | "dayPeriod";

/** A part, or the text that stands between two. */
export type DateFieldToken = { type: DateFieldPart } | { type: "literal"; text: string };

/** Which parts to write, and how: `{ month: "long", year: "numeric" }`. */
export type DateParts = Omit<
  Intl.DateTimeFormatOptions,
  "calendar" | "dateStyle" | "timeStyle" | "timeZone" | "timeZoneName" | "hour12" | "hourCycle"
>;

export interface FormatDateOptions {
  /** Default: the environment's own. */
  locale?: Locale | undefined;
  /** Default "medium": 24 Dec 2026. */
  dateStyle?: "full" | "long" | "medium" | "short" | undefined;
  /** Writes the time of a date-time too. "medium" has the seconds. */
  timeStyle?: "short" | "medium" | undefined;
  /** The parts one by one, instead of the two styles. */
  parts?: DateParts | undefined;
  /** Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** Default "gregory", also where the locale counts in another calendar. */
  calendar?: string | undefined;
}

export interface FormatTimeOptions {
  /** Default: the environment's own. */
  locale?: Locale | undefined;
  /** Default: the locale's. */
  hourCycle?: HourCycle | undefined;
  /** Writes the seconds too. Default `false`. */
  seconds?: boolean | undefined;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Kept by locale and options: making one takes as long as writing a hundred dates. */
function formatter(locale: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${String(locale)} ${JSON.stringify(options)}`;
  const kept = formatters.get(key);
  if (kept) return kept;
  const made = new Intl.DateTimeFormat(locale, {
    // th-TH would write 2569 and fa-IR 1405 for a value that says 2026.
    calendar: "gregory",
    timeZone: "UTC",
    ...options,
  });
  formatters.set(key, made);
  return made;
}

/** The value as a moment in UTC, which is the zone of every formatter here. */
function momentOf(value: PlainDate | PlainDateTime | PlainMonth): number {
  const at = value.indexOf("T");
  const day = value.length === 7 ? `${value}-01` : at < 0 ? value : value.slice(0, at);
  const time = parseTime(at < 0 ? "00:00" : value.slice(at + 1));
  if (!isPlainDate(day) || !time) {
    throw new RangeError(
      `${JSON.stringify(value)} is not a date such as "2026-12-24" or "2026-12-24T14:30"`,
    );
  }
  const seconds = (time.hours * 60 + time.minutes) * 60 + time.seconds;
  return (daysBetween("1970-01-01", day) * 86_400 + seconds) * 1000;
}

const clock = (hourCycle: HourCycle | undefined): Intl.DateTimeFormatOptions =>
  // Not hour12: older engines write midnight as 24:00 with it.
  hourCycle ? { hourCycle: hourCycle === 12 ? "h12" : "h23" } : {};

const clockParts = ["hour", "minute", "second", "dayPeriod"];

/** A space no line breaks at: it keeps a time, and "2026 г.", in one piece. */
const nbsp = "\u00a0";
/** An abbreviation behind a year, as in Russian, Bulgarian and Lithuanian. */
const abbreviation = /^ (?=\p{L}{1,2}\.)/u;

/**
 * Joins what Intl wrote. The spaces it puts there, narrow, thin, plain or not to be broken, change
 * with the engine and its age, and a server's text has to be the browser's. So they are set here.
 */
function join(parts: readonly { type: string; value: string }[]): string {
  return parts
    .map(({ type, value }, i) => {
      const before = parts[i - 1]?.type ?? "";
      const inTime =
        type === "dayPeriod" ||
        (type === "literal" &&
          clockParts.includes(before) &&
          clockParts.includes(parts[i + 1]?.type ?? ""));
      const text = value.replace(/\s/g, inTime ? nbsp : " ");
      return before === "year" ? text.replace(abbreviation, nbsp) : text;
    })
    .join("");
}

function dateOptions(
  options: FormatDateOptions,
  isMonth: boolean,
  hasTime: boolean,
): Intl.DateTimeFormatOptions {
  const { dateStyle = "medium", timeStyle, parts, hourCycle, calendar } = options;
  const system = calendar ? { calendar } : {};
  if (parts) return { ...parts, ...(parts.hour ? clock(hourCycle) : {}), ...system };
  if (isMonth) {
    const month = { full: "long", long: "long", medium: "short", short: "2-digit" } as const;
    return { month: month[dateStyle], year: "numeric", ...system };
  }
  return {
    dateStyle,
    ...(timeStyle && hasTime ? { timeStyle, ...clock(hourCycle) } : {}),
    ...system,
  };
}

/** Writes a day, a month or a date-time in the locale's own way. Throws when it is none of them. */
export function formatDate(
  value: PlainDate | PlainDateTime | PlainMonth,
  options: FormatDateOptions = {},
): string {
  const wanted = dateOptions(options, value.length === 7, value.includes("T"));
  return join(formatter(options.locale, wanted).formatToParts(momentOf(value)));
}

/** Writes "14:30", or the time of a date-time, as "14:30" or "2:30 PM". */
export function formatTimeOfDay(
  value: PlainTime | PlainDateTime,
  options: FormatTimeOptions = {},
): string {
  const { locale, hourCycle, seconds } = options;
  const wanted = { timeStyle: seconds ? "medium" : "short", ...clock(hourCycle) } as const;
  const hasDate = value.includes("T");
  if (!hasDate && !parseTime(value)) {
    throw new RangeError(`${JSON.stringify(value)} is not a time such as "14:30"`);
  }
  const moment = momentOf(hasDate ? value : `1970-01-01T${value}`);
  return join(formatter(locale, wanted).formatToParts(moment));
}

/**
 * Writes a range and says what both ends share once: "24–28 December 2026". A range that is open
 * on one side has a dash there, and one without ends is an empty text.
 */
export function formatDateRange(range: DateRange, options: FormatDateOptions = {}): string {
  const { start, end } = range;
  if (!start || !end) {
    if (start) return `${formatDate(start, options)} –`;
    return end ? `– ${formatDate(end, options)}` : "";
  }
  const isMonth = start.length === 7 && end.length === 7;
  const wanted = dateOptions(options, isMonth, start.includes("T") || end.includes("T"));
  const [from, to] = [momentOf(start), momentOf(end)];
  const parts = formatter(options.locale, wanted).formatRangeToParts(
    Math.min(from, to),
    Math.max(from, to),
  );
  // Engines differ in the spaces around the dash. As in print: none between two words, as in
  // "24–28 December", and one on each side of it between longer texts.
  const first = parts.filter(({ source }) => source === "startRange").map(({ value }) => value);
  const dash = /\s/.test(first.join("")) ? " – " : "–";
  return join(
    parts.map(({ type, value }) => ({
      type,
      value: value.replace(/\s*–\s*/, dash).replace(/\s*~\s*/, "~"),
    })),
  );
}

/** Whether the locale's clock counts to 12 or to 23. */
export function hourCycleOf(locale?: Locale): HourCycle {
  const { hourCycle } = formatter(locale, { hour: "numeric" }).resolvedOptions();
  return hourCycle === "h11" || hourCycle === "h12" ? 12 : 24;
}

/** Marks that say which way text runs. People don't type them, and in a field they'd be stray characters. */
const directionMarks = /[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g;

const fieldParts: readonly string[] = [
  "year",
  "month",
  "day",
  "hour",
  "minute",
  "second",
  "dayPeriod",
] satisfies DateFieldPart[];

export interface DateFieldOrderOptions {
  /** Default: the locale's. With 12 there is a part "dayPeriod" for AM and PM. */
  hourCycle?: HourCycle | undefined;
  /** Leaves the date out, and `granularity` is "minute" by default. Default `false`. */
  timeOnly?: boolean | undefined;
}

/** The parts of a date in the order the locale writes them, with the texts between and around them. */
export function dateFieldOrder(
  locale: Locale,
  granularity?: DateGranularity,
  options: DateFieldOrderOptions = {},
): DateFieldToken[] {
  const last = granularity ?? (options.timeOnly ? "minute" : "day");
  const hasTime = last !== "month" && last !== "day";
  // Intl writes a date when it is asked for nothing.
  if (options.timeOnly && !hasTime) return [];
  const wanted: Intl.DateTimeFormatOptions = {};
  if (!options.timeOnly) {
    wanted.year = "numeric";
    wanted.month = "2-digit";
    if (last !== "month") wanted.day = "2-digit";
  }
  if (hasTime) {
    wanted.hour = "2-digit";
    if (last !== "hour") wanted.minute = "2-digit";
    if (last === "second") wanted.second = "2-digit";
    Object.assign(wanted, clock(options.hourCycle));
  }
  const tokens: DateFieldToken[] = [];
  for (const { type, value } of formatter(locale, wanted).formatToParts(0)) {
    if (fieldParts.includes(type)) tokens.push({ type: type as DateFieldPart });
    else if (type === "literal") {
      const text = value.replace(directionMarks, "").replace(/\s+/g, " ");
      const before = tokens.at(-1);
      if (before?.type === "literal") before.text += text;
      else if (text) tokens.push({ type, text });
    }
  }
  return tokens;
}

/** What each part of a date is called in the locale's language: "day", "month", "AM/PM". */
export function dateFieldNames(locale?: Locale): Record<DateFieldPart, string> {
  const names = new Intl.DisplayNames(locale, { type: "dateTimeField" });
  return Object.fromEntries(fieldParts.map((part) => [part, names.of(part) ?? part])) as Record<
    DateFieldPart,
    string
  >;
}

/** Day, month and year. */
const hints: Readonly<Record<string, string>> = {
  bg: "дд мм гггг",
  ca: "dd mm aaaa",
  cs: "dd mm rrrr",
  da: "dd mm åååå",
  de: "TT MM JJJJ",
  el: "ηη μμ εεεε",
  en: "dd mm yyyy",
  es: "dd mm aaaa",
  fi: "pp kk vvvv",
  fr: "jj mm aaaa",
  hu: "nn hh éééé",
  it: "gg mm aaaa",
  ja: "日 月 年",
  ko: "일 월 년",
  nb: "dd mm åååå",
  nl: "dd mm jjjj",
  nn: "dd mm åååå",
  no: "dd mm åååå",
  pl: "dd mm rrrr",
  pt: "dd mm aaaa",
  ru: "дд мм гггг",
  sk: "dd mm rrrr",
  sv: "dd mm åååå",
  tr: "gg aa yyyy",
  uk: "дд мм рррр",
  zh: "日 月 年",
};

/** What an empty part shows: "dd", German "TT". Dashes for a time, and in a language that has no letters here. */
export function dateFieldHint(locale: Locale, part: DateFieldPart): string {
  const at = ["day", "month", "year"].indexOf(part);
  const letters = hints[localeOf(locale).language]?.split(" ")[at];
  return letters ?? (part === "year" ? "----" : "--");
}

/** The seven days of the week by name, from the first day of the locale's week or from `weekStartsOn`. */
export function weekdayNames(
  locale?: Locale,
  style: "long" | "short" | "narrow" = "long",
  weekStartsOn: number = weekStartOf(locale),
): string[] {
  // 4 January 1970 was a Sunday.
  return Array.from({ length: 7 }, (_, i) =>
    formatDate(addDays("1970-01-04", (weekStartsOn + i) % 7), {
      locale,
      parts: { weekday: style },
    }),
  );
}

/** Writes digits of any script as 0 to 9: "٢٤" is "24". */
export function normalizeDigits(text: string): string {
  // Unicode has the ten digits of a script in a row, sometimes several such rows one after another.
  return text.replace(/(?![0-9])\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0) ?? 0;
    let before = 0;
    while (/\p{Nd}/u.test(String.fromCodePoint(code - before - 1))) before++;
    return String(before % 10);
  });
}

/**
 * Why a text gives no value. "incomplete": a part is missing, such as the month. "impossible": no
 * such day or time, such as 31 April. "unknown": it holds something that is no part of one.
 */
export type TypedError = "empty" | "incomplete" | "impossible" | "unknown";

/** One of the two is there. */
export type TypedDate =
  { value: PlainDate; error?: undefined } | { value?: undefined; error: TypedError };

export type TypedTime =
  | {
      value: PlainTime;
      /** Set when the clock counts to 12 and the text said neither AM nor PM: it was read as on a clock to 23. */
      halfMissing?: true | undefined;
      error?: undefined | undefined;
    }
  | { value?: undefined; error: TypedError };

/** Makes what is typed and what Intl writes alike: no accents, no capitals, no marks, plain digits. */
const fold = (text: string) =>
  normalizeDigits(
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(directionMarks, "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/ı/g, "i"),
  ).trim();

/** Scripts that write words without spaces between them, and Hebrew, which joins "in" to the month. */
const joined =
  /[\u0590-\u05ff\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
const wordsOf = (text: string) => text.match(/[\p{L}\p{M}]+/gu) ?? [];

interface Meaning {
  month?: number | undefined;
  weekday?: true | undefined;
}

interface Vocabulary {
  /** The locale's words by their folded text. One that means nothing by itself, such as "de", is `{}`. */
  words: Map<string, Meaning>;
  /** Those of scripts without spaces, the longest first, and "th 5", a Vietnamese Thursday. */
  phrases: string[];
  /** The order of a date in digits, such as "dmy". */
  digits: string;
  /** Whether the day comes before the month when there is no year. */
  dayFirst: boolean;
  /** Whether the year comes first when the month is a word. */
  yearFirst: boolean;
}

const vocabularies = new Map<string, Vocabulary>();

/** Reads the locale's words out of the dates that Intl writes, so no language needs a list here. */
function vocabularyOf(locale: Locale): Vocabulary {
  const key = String(locale);
  const kept = vocabularies.get(key);
  if (kept) return kept;

  const words = new Map<string, Meaning>();
  const phrases = new Set<string>();
  const learn = (text: string, meaning: Meaning) => {
    // Two meanings of one word stay beside each other: "mar" is Tuesday and March in Italian.
    words.set(text, { ...words.get(text), ...meaning });
    if (joined.test(text) || /\d/.test(text)) phrases.add(text);
  };
  const read = (part: Intl.DateTimeFormatPart, month: number) => {
    const { type } = part;
    if (type !== "literal" && type !== "era" && type !== "month" && type !== "weekday") return;
    const text = fold(part.value).replace(/^[\s\p{P}]+|[\s\p{P}]+$/gu, "");
    const parts = wordsOf(text);
    if (parts.length === 0) return;
    const meaning: Meaning =
      type === "weekday"
        ? { weekday: true }
        : type === "month" && !/\d/.test(text)
          ? { month }
          : {};
    if (joined.test(text)) {
      if (!/\d/.test(text)) return learn(text, meaning);
    } else if (type === "weekday" && /\d/.test(text)) return learn(text, meaning);
    // "tháng 12" and "12月" hold their number, so the word itself says nothing.
    const longest = parts.reduce((a, b) => (b.length > a.length ? b : a));
    for (const word of parts) learn(word, type === "weekday" || word === longest ? meaning : {});
  };

  const styles: Intl.DateTimeFormatOptions[] = [
    { dateStyle: "full" },
    { dateStyle: "long" },
    { dateStyle: "medium" },
    { dateStyle: "short" },
    // A month beside a day has another ending than one alone in Greek, Polish and more.
    { month: "long", day: "numeric" },
    { month: "short", day: "numeric" },
    { month: "long" },
    { month: "short" },
    { weekday: "long" },
    { weekday: "short" },
  ];
  for (const style of styles) {
    const write = formatter(locale, style);
    // Twelve days, each in another month, that together have every weekday.
    for (let month = 1; month <= 12; month++) {
      const first = new Date(Date.UTC(2026, month - 1, 1)).getUTCDay();
      const day = Date.UTC(2026, month - 1, 8 + ((month + 7 - first) % 7));
      for (const part of write.formatToParts(day)) read(part, month);
    }
  }
  // What people type and Intl doesn't write: 24th, 1er, 1º, den 24.
  for (const word of "st nd rd th of the er e o le el il del den der".split(" ")) learn(word, {});

  const order = (options: Intl.DateTimeFormatOptions) =>
    formatter(locale, options)
      .formatToParts(0)
      .map(({ type }) => (/^(year|month|day)$/.test(type) ? type.charAt(0) : ""))
      .join("");
  const made: Vocabulary = {
    words,
    phrases: [...phrases].sort((a, b) => b.length - a.length),
    digits: order({ year: "numeric", month: "2-digit", day: "2-digit" }),
    dayFirst: order({ month: "numeric", day: "numeric" }) === "dm",
    yearFirst: order({ year: "numeric", month: "long", day: "numeric" }).startsWith("y"),
  };
  vocabularies.set(key, made);
  return made;
}

/** What a typed word means. From three letters on, the beginning of a name does: "sept", "thurs". */
function meaningOf(word: string, { words }: Vocabulary): Meaning | undefined {
  const exact = words.get(word);
  if (exact?.month || word.length < 3) return exact;
  const months = new Set<number>();
  let weekday = exact?.weekday;
  for (const [name, meaning] of words) {
    if (!name.startsWith(word)) continue;
    if (meaning.month) months.add(meaning.month);
    if (meaning.weekday) weekday = true;
  }
  const [month] = months.size === 1 ? months : [];
  if (!month && !weekday) return exact;
  return { ...(month && { month }), ...(weekday && { weekday }) };
}

/** The numbers and the month's name in a text, or `null` when it holds anything else. */
function readWords(
  text: string,
  vocabulary: Vocabulary,
): { numbers: string[]; month: number | undefined } | null {
  const numbers: string[] = [];
  const found: Meaning[] = [];
  let at = 0;
  while (at < text.length) {
    const rest = text.slice(at);
    // One with a digit in it stands in front of a date only: "th 5" is also "month 5".
    const phrase = vocabulary.phrases.find(
      (one) =>
        rest.startsWith(one) &&
        (!/\d/.test(one) || (at === 0 && !/^[\p{L}\d]/u.test(rest.slice(one.length)))),
    );
    const token = phrase ?? /^(?:\d+|[\p{L}\p{M}]+|[\s\p{P}])/u.exec(rest)?.[0];
    if (!token) return null;
    at += token.length;
    if (!phrase && /^\d/.test(token)) numbers.push(token);
    else if (phrase || /^[\p{L}\p{M}]/u.test(token)) {
      const meaning = meaningOf(token, vocabulary);
      if (!meaning) return null;
      if (meaning.month) found.push(meaning);
    }
  }
  // "mar 24 mar 2026": the first is the Tuesday.
  const weekday = found.length > 1 ? found.findIndex((meaning) => meaning.weekday) : -1;
  if (weekday >= 0) found.splice(weekday, 1);
  return found.length > 1 ? null : { numbers, month: found[0]?.month };
}

const two = (value: number | string) => String(value).padStart(2, "0");

/** The day, when there is one. */
function dayOf(year: string, month: number | string, day: number | string): PlainDate | undefined {
  const date = `${year}-${two(month)}-${two(day)}`;
  return isPlainDate(date) ? date : undefined;
}

export interface ParseDateOptions {
  /** Default: the environment's own. */
  locale?: Locale | undefined;
  /** The reader's day. A year of two digits, and one left out, are counted from it. */
  today: PlainDate;
  /** Which year a date without one gets: the nearest to today, the next to come or the last gone by. Default "nearest". */
  bias?: "nearest" | "future" | "past" | undefined;
}

/** "26" is a year from 80 years ago to 19 years ahead. */
function fullYear(typed: string, today: PlainDate): string {
  if (typed.length !== 2) return typed;
  const last = Number(today.slice(0, 4)) + 19;
  return String(last - ((((last - Number(typed)) % 100) + 100) % 100)).padStart(4, "0");
}

function withoutYear(
  month: number | string,
  day: number | string,
  { today, bias = "nearest" }: ParseDateOptions,
): PlainDate | undefined {
  const now = Number(today.slice(0, 4));
  const away = (date: PlainDate) => Math.abs(daysBetween(today, date));
  // 29 February may be eight years off: 2100 has none.
  return Array.from({ length: 17 }, (_, i) =>
    dayOf(String(now + 8 - i).padStart(4, "0"), month, day),
  )
    .filter((date) => date !== undefined)
    .filter((date) => (bias === "future" ? date >= today : bias === "past" ? date <= today : true))
    .sort((a, b) => away(a) - away(b))[0];
}

const dateOr = (date: PlainDate | undefined): TypedDate =>
  date ? { value: date } : { error: "impossible" };

/** "24122026" and "241226", as people type who don't look up. */
function readBlock(typed: string, order: string, options: ParseDateOptions): TypedDate {
  const cut = (order: string) => {
    let at = 0;
    const part = { y: "", m: "", d: "" };
    for (const name of order) {
      const length = name === "y" ? typed.length - 4 : 2;
      part[name as "y"] = typed.slice(at, at + length);
      at += length;
    }
    return dayOf(fullYear(part.y, options.today), part.m, part.d);
  };
  const own = cut(order);
  const iso = typed.length === 8 ? cut("ymd") : undefined;
  // 20121224 could be 20 December 1224, which nobody means.
  return dateOr(iso && (!own || own < "1500") ? iso : own);
}

/**
 * Reads a date that a person typed or pasted: digits in the locale's order, "2026-12-24" in every
 * locale, and names of months, short, long or without their accents. The day and the month change
 * places only when they can't be read otherwise, so "13/2" is 13 February in the US too, but "2/3"
 * is the locale's. It never turns a day that doesn't exist into another.
 */
export function parseTypedDate(text: string, options: ParseDateOptions): TypedDate {
  const { locale, today } = options;
  const typed = fold(text);
  if (!typed) return { error: "empty" };
  // A time beside it could belong to another zone, where the day is another: that is the caller's to say.
  if (/\d\s*:\s*\d/.test(typed)) return { error: "unknown" };
  const vocabulary = vocabularyOf(locale);
  const read = readWords(typed, vocabulary);
  if (!read) return { error: "unknown" };

  const { numbers, month } = read;
  const isYear = (number: string | undefined) => (number?.length ?? 0) > 2;
  if (month === undefined && numbers.length === 1) {
    const [only = ""] = numbers;
    if (only.length === 8 || only.length === 6) return readBlock(only, vocabulary.digits, options);
  }
  if (
    numbers.length > (month === undefined ? 3 : 2) ||
    numbers.some((number) => number.length > 4) ||
    numbers.filter(isYear).length > 1 ||
    (numbers.length === 0 && month === undefined)
  ) {
    return { error: "unknown" };
  }

  let year: string | undefined;
  let rest = numbers;
  if (numbers.length === (month === undefined ? 3 : 2)) {
    const marked = numbers.findIndex(
      (number) => isYear(number) || (month !== undefined && Number(number) > 31),
    );
    const first = month === undefined ? vocabulary.digits.startsWith("y") : vocabulary.yearFirst;
    const at = marked >= 0 ? marked : first ? 0 : numbers.length - 1;
    if (at === 1 && numbers.length === 3) return { error: "unknown" };
    year = numbers[at];
    rest = numbers.filter((_, i) => i !== at);
    // Half typed: "24/12/2" and "24/12/202".
    if (year?.length !== 2 && year?.length !== 4) return { error: "incomplete" };
    year = fullYear(year, today);
  } else if (numbers.some((number) => isYear(number) || (month && Number(number) > 31))) {
    return { error: "incomplete" };
  }

  const make = (month: number | string, day: number | string) =>
    year === undefined ? withoutYear(month, day, options) : dayOf(year, month, day);
  const [a, b] = rest;
  if (a === undefined) return { error: "incomplete" };
  if (month !== undefined) return dateOr(make(month, a));
  if (b === undefined) return { error: "incomplete" };
  // What begins with a whole year goes on with the month everywhere.
  if (isYear(numbers[0])) return dateOr(make(a, b));
  const dayFirst =
    year !== undefined && !numbers.some(isYear)
      ? vocabulary.digits.indexOf("d") < vocabulary.digits.indexOf("m")
      : vocabulary.dayFirst;
  return dateOr(dayFirst ? (make(b, a) ?? make(a, b)) : (make(a, b) ?? make(b, a)));
}

export interface ParseTimeOptions {
  /** Its words for AM and PM are read, beside the English ones. Default: the environment's own. */
  locale?: Locale | undefined;
  /** Default: the locale's. */
  hourCycle?: HourCycle | undefined;
}

const halves = new Map<string, Map<string, "am" | "pm">>();
const lettersOf = (text: string) => wordsOf(fold(text)).join("");

function halvesOf(locale: Locale): Map<string, "am" | "pm"> {
  const key = String(locale);
  const kept = halves.get(key);
  if (kept) return kept;
  const made = new Map<string, "am" | "pm">();
  for (const style of [{ hour: "numeric", hourCycle: "h12" }, { timeStyle: "short" }] as const) {
    for (let hour = 0; hour < 24; hour++) {
      for (const part of formatter(locale, style).formatToParts(hour * 3_600_000)) {
        if (part.type === "dayPeriod") made.set(lettersOf(part.value), hour < 12 ? "am" : "pm");
      }
    }
  }
  for (const half of ["am", "pm"] as const) made.set(half, half).set(half.charAt(0), half);
  halves.set(key, made);
  return made;
}

/** Words beside the numbers of a time that change nothing: "21 h 30", "kl. 21.30", "a las 21:30". */
const timeWord =
  /^(?:hrs?|hours?|h|uhr|at|alas|as|um|klo?|ч|mins?|m|secs?|s|時|时|点|點|分|秒|시|분|초)/;

/** Reads a time that a person typed or pasted: "930", "9.30", "9:30 pm", "21h30", "0:05". */
export function parseTypedTime(text: string, options: ParseTimeOptions = {}): TypedTime {
  const { locale, hourCycle = hourCycleOf(locale) } = options;
  const typed = fold(text);
  if (!typed) return { error: "empty" };
  if (/[^\p{L}\p{M}\d\s:.,'’\u05f3\u05f4]/u.test(typed)) return { error: "unknown" };

  const known = halvesOf(locale);
  let half: "am" | "pm" | undefined;
  for (const [i, run] of typed.split(/\d+/).entries()) {
    const word = lettersOf(run);
    // "à 21h": in front of the number it is "at". Behind it, "9a" is 9 AM.
    if (i === 0 && word === "a") continue;
    const rest = known.has(word) ? word : word.replace(timeWord, "");
    if (!rest) continue;
    const said = known.get(rest);
    if (!said || (half && half !== said)) return { error: "unknown" };
    half = said;
  }

  let numbers = typed.match(/\d+/g) ?? [];
  const [only = ""] = numbers;
  if (numbers.length === 0) return { error: half ? "incomplete" : "unknown" };
  if (numbers.length === 1 && only.length > 2) {
    if (only.length === 5 || only.length > 6) return { error: "unknown" };
    // 930 is 9:30, 0930 as well, and 093015 has its seconds.
    numbers =
      two(only.slice(0, only.length % 2 || 2))
        .concat(only.slice(only.length % 2 || 2))
        .match(/../g) ?? [];
  }
  if (numbers.length > 3 || numbers.some((number) => number.length > 2)) {
    return { error: "unknown" };
  }
  if (numbers.slice(1).some((number) => number.length < 2)) return { error: "incomplete" };

  let hours = Number(numbers[0]);
  // On a clock to 12, 12 AM is midnight and 12 PM is noon. "21:30 pm" says the same thing twice.
  if (half === "am" && hours > 12) return { error: "impossible" };
  if (half && hours <= 12) hours = (hours % 12) + (half === "pm" ? 12 : 0);
  const value = [two(hours), numbers[1] ?? "00", ...numbers.slice(2)].join(":");
  if (!parseTime(value)) return { error: "impossible" };
  const unclear = hourCycle === 12 && !half && hours > 0 && hours <= 12;
  return unclear ? { value, halfMissing: true } : { value };
}
