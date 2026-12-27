import {
  type FormatDateOptions,
  formatDate,
  type HourCycle,
  hourCycleOf,
  normalizeDigits,
  parseTypedDate,
  parseTypedTime,
  weekdayNames,
} from "./date-format.js";
import { type PeriodUnit, periodOf, periodRange } from "./date-periods.js";
import {
  addDays,
  addMonths,
  addYears,
  daysBetween,
  isPlainDate,
  localeOf,
  type PlainDate,
  type PlainDateTime,
  type PlainTime,
  parseTime,
  timeToMinutes,
  weekStartOf,
} from "./date-utils.js";

type Locale = Intl.LocalesArgument;

/** One way to take what somebody wrote. */
export interface LooseDateReading {
  /** "2026-12-25", or "2026-12-25T15:00" with `withTime`. */
  value: PlainDate | PlainDateTime;
  /** The date in full, with its weekday and year: "Friday 25 December 2026". */
  label: string;
  /** What was written: a date, a distance from today such as "in 3 weeks", or a day of the week. */
  kind: "date" | "relative" | "weekday";
}

export interface ParseLooseDateOptions {
  /** The language that is read, and that the labels are in. Default: the environment's own. */
  locale?: Locale | undefined;
  /** The writer's day. "tomorrow" is counted from it. */
  today: PlainDate;
  /** Where "Friday" and "24/12" are looked for first: ahead, behind, or whichever is closer. Default "future". */
  bias?: "future" | "past" | "nearest" | undefined;
  /** Reads a time beside the date, "tomorrow at 3pm", and gives date-times. Default `false`. */
  withTime?: boolean | undefined;
  /** The time of a date that was written without one, with `withTime`. Default "09:00". */
  defaultTime?: PlainTime | undefined;
  /** How the time in the labels is written, and "at 3" is read. Default: the locale's clock. */
  hourCycle?: HourCycle | undefined;
  /**
   * Words of your own, such as "payday". It is asked first, and gives a date, a date-time, or `null`
   * for a text it doesn't know.
   */
  parse?:
    | ((
        text: string,
        context: { today: PlainDate; locale: Locale },
      ) => PlainDate | PlainDateTime | null | undefined)
    | undefined;
}

type Unit = "day" | "week" | "month" | "year";
type Found = Pick<LooseDateReading, "value" | "kind">;

/** So many units from today. `named` is "next week", which may also mean its first day. */
interface Step {
  unit: Unit;
  count: number;
  named?: boolean | undefined;
}

interface Table {
  /** Phrases without a number, by their letters: "tomorrow", "nextweek". */
  words: Map<string, Step>;
  /** Phrases with one, by the letters around it, "in#weeks", and whether they look back or ahead. */
  patterns: Map<string, Step>;
  /** The days of the week, 0 for Sunday, by their long and short names. */
  weekdays: Map<string, number>;
}

const MOST = 5;
/** No date is longer than this in any language. A whole mail that was pasted isn't searched for one. */
const LONGEST = 200;

/** No capitals, no accents, plain digits. "ı" is what Turkish makes of "I". */
const fold = (text: string) =>
  normalizeDigits(
    text
      .normalize("NFKD")
      .replace(/[\u0300-\u036f\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "")
      .normalize("NFC")
      .toLowerCase()
      .replace(/ı/g, "i"),
  );
/** Letters and digits alone: engines differ in spaces and full stops, and people do too. */
const squash = (text: string) => fold(text).replace(/[\s\p{P}]+/gu, "");

const tables = new Map<string, Table>();

/**
 * What the language calls its days and distances. Intl writes "in 3 weeks", and here it is read the
 * other way round, so no language needs a list. Made once for a language: some hundred short texts.
 */
function tableOf(locale: Locale): Table {
  const key = String(locale);
  const kept = tables.get(key);
  if (kept) return kept;
  const table: Table = { words: new Map(), patterns: new Map(), weekdays: new Map() };
  const learn = (written: string, step: Step) => {
    // Hebrew writes "in two weeks (2)".
    const text = squash(written.replace(/\(\p{Nd}+\)/gu, ""));
    const pattern = text.replace(/\d+/, "#");
    const [into, by] = pattern === text ? [table.words, text] : [table.patterns, pattern];
    if (!into.has(by)) into.set(by, step);
  };
  const named = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  for (const count of [0, 1, -1, 2, -2, 3, -3]) {
    learn(named.format(count, "day"), { unit: "day", count });
  }
  const units = ["day", "week", "month", "year"] as const;
  for (const unit of units.slice(1)) {
    for (const count of [1, -1]) learn(named.format(count, unit), { unit, count, named: true });
  }
  for (const style of ["long", "short"] as const) {
    const format = new Intl.RelativeTimeFormat(locale, { style });
    // One number for each plural there is: 1, 2, 3, 5, 11 and 21 have six forms in Arabic.
    for (const unit of units) {
      for (const number of [1, 2, 3, 5, 11, 21]) {
        for (const count of [number, -number]) learn(format.format(count, unit), { unit, count });
      }
    }
    weekdayNames(locale, style, 0).forEach((name, day) => {
      table.weekdays.set(squash(name), day);
    });
  }
  tables.set(key, table);
  return table;
}

/** "one" to "twelve", and "a": the numbers people write out in English. */
const numbers = "a one two three four five six seven eight nine ten eleven twelve".split(" ");

/** English as people write it, in the form that Intl has: "two weeks from now" is "in 2 weeks". */
function plainEnglish(text: string): string {
  return fold(text)
    .replace(/[\s,.]+/g, " ")
    .trim()
    .replace(/\b([a-z]+) (?=(?:day|week|fortnight|month|year)s?\b)/g, (all, word: string) => {
      const at = numbers.indexOf(word === "an" ? "a" : word);
      return at < 0 ? all : `${Math.max(at, 1)} `;
    })
    .replace(/\b(\d+) fortnights?\b/, (_, count) => `${Number(count) * 2} weeks`)
    .replace(/^(.*\d.*) from (?:now|today)$/, "in $1")
    .replace(/^(?:on|by|the) /, "");
}

interface Context {
  today: PlainDate;
  bias: "future" | "past" | "nearest";
  table: Table;
  weekStartsOn: number;
}

function move({ today }: Context, { unit, count }: Step): PlainDate {
  if (unit === "month") return addMonths(today, count);
  if (unit === "year") return addYears(today, count);
  return addDays(today, unit === "week" ? count * 7 : count);
}

const periodAt = (context: Context, date: PlainDate, unit: PeriodUnit) =>
  periodRange(periodOf(date, unit, context), context);

/** The day of the week around today, the one that is meant first. */
function weekdayFrom(day: number, { today, bias }: Context): PlainDate[] {
  // 4 January 1970 was a Sunday.
  const now = ((daysBetween("1970-01-04", today) % 7) + 7) % 7;
  const ahead = (day - now + 7) % 7;
  // Who writes "Friday" on a Friday mostly means another one, or they would write "today".
  if (ahead === 0) {
    const days = { future: [7, 0], past: [-7, 0], nearest: [0] }[bias];
    return days.map((by) => addDays(today, by));
  }
  const back = ahead - 7;
  const days = {
    future: [ahead],
    past: [back],
    nearest: ahead <= 3 ? [ahead, back] : [back, ahead],
  };
  return days[bias].map((by) => addDays(today, by));
}

/** The value of what the text says, or of everything that begins with it from three letters on. */
function lookUp<Value>(map: Map<string, Value>, text: string, begins: boolean): Value[] {
  const exact = map.get(text);
  if (exact !== undefined) return [exact];
  if (!begins || text.length < 3) return [];
  return [...new Set([...map].filter(([word]) => word.startsWith(text)).map(([, value]) => value))];
}

/** What people say in English and Intl doesn't write. */
function readEnglish(text: string, context: Context): Found[] {
  const { today, table, bias } = context;
  const relative = (values: PlainDate[]): Found[] =>
    values.map((value) => ({ value, kind: "relative" }));
  const around = /^day (after tomorrow|before yesterday)$/.exec(text)?.[1];
  if (around) return relative([addDays(today, around === "after tomorrow" ? 2 : -2)]);

  const [, edge, which, unit] =
    /^(start|beginning|end) of (?:the )?(?:(this|next|last) )?(week|month|quarter|year)$/.exec(
      text,
    ) ?? [];
  if (unit) {
    const side = edge === "end" ? "end" : "start";
    const at = (count: number) => {
      const by = unit === "quarter" ? ("month" as const) : (unit as Unit);
      const date = move(context, { unit: by, count: unit === "quarter" ? count * 3 : count });
      return periodAt(context, date, unit as PeriodUnit)[side];
    };
    if (which) return relative([at({ this: 0, next: 1, last: -1 }[which] ?? 0)]);
    // "start of month" on the 24th is the next one, for somebody who plans.
    const both = bias === "past" ? [at(0), at(-1)] : [at(0), at(1)];
    const fits = (date: PlainDate) => (bias === "past" ? date <= today : date >= today);
    return relative(both.sort((a, b) => Number(fits(b)) - Number(fits(a))).slice(0, 1));
  }

  const [, word, name = ""] = /^(this|next|last|past|coming) (\w+)$/.exec(text) ?? [];
  if (!word) return [];
  return lookUp(table.weekdays, name, true).flatMap((day): Found[] => {
    const [coming = today] = weekdayFrom(day, { ...context, bias: "future" });
    const [gone = today] = weekdayFrom(day, { ...context, bias: "past" });
    const { start } = periodAt(context, today, "week");
    // The day in the week that begins with `start`.
    const inWeek = (count: number) => {
      const first = addDays(start, count * 7);
      return addDays(first, (day - context.weekStartsOn + 7) % 7);
    };
    const inThis = inWeek(0);
    const values = {
      // On a Thursday, this week's Monday is over.
      this: inThis < today && bias !== "past" ? [coming, inThis] : [inThis, coming],
      coming: [coming],
      // People disagree about both, so they see both.
      next: [inWeek(1), coming],
      last: [gone, inWeek(-1)],
      past: [gone],
    }[word];
    return (values ?? []).map((value) => ({ value, kind: "weekday" }));
  });
}

/** "2/3" is another day in another country. Only for a date in digits whose parts could change places. */
function otherWayRound(text: string, value: PlainDate, options: ParseLooseDateOptions): Found[] {
  if (!/^\s*\p{Nd}{1,2}\s*[/.\-\s]\s*\p{Nd}{1,2}(\D|$)/u.test(text) || /\p{L}/u.test(text))
    return [];
  return ["en-US", "en-GB"].flatMap((locale) => {
    const other = parseTypedDate(text, { today: options.today, bias: options.bias, locale }).value;
    return other && other !== value ? [{ value: other, kind: "date" as const }] : [];
  });
}

function readDay(text: string, options: ParseLooseDateOptions, context: Context): Found[] {
  const { locale, today } = options;
  const { value } = parseTypedDate(text, { locale, today, bias: context.bias });
  if (value) return [{ value, kind: "date" }, ...otherWayRound(text, value, options)];

  const isEnglish = localeOf(locale).language === "en";
  const written = isEnglish ? plainEnglish(text) : text;
  const found = isEnglish ? readEnglish(written, context) : [];
  if (found.length > 0) return found;

  // Without its punctuation "1.5 weeks" would be 15 weeks, and "-3 days" be ahead.
  if (/\d[\s\p{P}]+\d|(?:^|\s)[-−]\d/u.test(fold(text))) return [];
  const { table } = context;
  const typed = squash(written);
  const [number, ...more] = typed.match(/\d+/g) ?? [];
  if (number !== undefined) {
    const step = table.patterns.get(typed.replace(/\d+/, "#"));
    if (!step || more.length > 0 || number.length > 4) return [];
    const count = Number(number) * Math.sign(step.count);
    return [{ value: move(context, { unit: step.unit, count }), kind: "relative" }];
  }
  // The whole word first. "tom" counts when nothing is called that, as "thurs" does.
  for (const begins of [false, true]) {
    const steps = lookUp(table.words, typed, begins);
    const days = lookUp(table.weekdays, typed, begins);
    const readings = [
      ...steps.flatMap((step): Found[] => {
        const value = move(context, step);
        const isWhole = step.named && !begins;
        const first = isWhole ? [periodAt(context, value, step.unit).start] : [];
        return [value, ...first].map((value) => ({ value, kind: "relative" }));
      }),
      ...days.flatMap((day) =>
        weekdayFrom(day, context).map((value): Found => ({ value, kind: "weekday" })),
      ),
    ];
    if (readings.length > 0) return readings;
  }
  return [];
}

/** The times a text can mean. "at 3" on a clock to 12 is the one by day first. */
function readTimes(text: string, { locale, hourCycle }: ParseLooseDateOptions): PlainTime[] {
  const read = parseTypedTime(text, { locale, hourCycle });
  if (read.value === undefined) return [];
  const { value } = read;
  if (!read.halfMissing) return [value];
  const hour = Number(value.slice(0, 2));
  const other = `${String((hour + 12) % 24).padStart(2, "0")}${value.slice(2)}`;
  return hour > 6 ? [value, other] : [other, value];
}

/** Whether it says that it is a time: "15:00", "3pm" or "at 3", but not the "2026" of "24 12 2026". */
const saysTime = (text: string) => /\d[:.]\d|\p{L}/u.test(normalizeDigits(text));

function readDayAndTime(text: string, options: ParseLooseDateOptions, context: Context): Found[] {
  const { today, defaultTime = "09:00" } = options;
  const alone = readDay(text, options, context);
  if (alone.length > 0) {
    return alone.map(({ value, kind }) => ({ value: `${value}T${defaultTime}`, kind }));
  }
  const parts = text.split(/\s+/);
  for (let at = 1; at < parts.length; at++) {
    const sides = [parts.slice(0, at).join(" "), parts.slice(at).join(" ")] as const;
    // "tomorrow at 3pm", and "3pm tomorrow".
    for (const [day, time] of [sides, [sides[1], sides[0]]] as const) {
      const times = saysTime(time) ? readTimes(time, options) : [];
      const days = times.length > 0 ? readDay(day.replace(/,$/, ""), options, context) : [];
      const found = days.flatMap(({ value, kind }) =>
        times.map((time) => ({ value: `${value}T${time}`, kind })),
      );
      if (found.length > 0) return found;
    }
  }
  // A time alone is today's, or that of the day beside it, as only the writer knows if it is past.
  const beside = addDays(today, context.bias === "past" ? -1 : 1);
  const times = saysTime(text) ? readTimes(text, options).slice(0, 1) : [];
  return [today, beside].flatMap((day) =>
    times.map((time) => ({ value: `${day}T${time}`, kind: "relative" as const })),
  );
}

/** What your own function said, in the form that is asked for. */
function ownReading(text: string, options: ParseLooseDateOptions): Found[] {
  const { parse, today, locale, withTime, defaultTime = "09:00" } = options;
  const [day, time] = parse?.(text, { today, locale })?.split("T") ?? [];
  if (!isPlainDate(day)) return [];
  if (!withTime) return [{ value: day, kind: "date" }];
  return [{ value: `${day}T${parseTime(time) ? time : defaultTime}`, kind: "date" }];
}

/**
 * Reads a date as people write it: "24 dec", "tomorrow", "in 3 weeks", "Friday", in the words of the
 * reader's language. Gives up to five readings, the likeliest first, and none for a text it can't read.
 * It reads a date, not a sentence.
 */
export function parseLooseDate(text: string, options: ParseLooseDateOptions): LooseDateReading[] {
  const { locale, today, bias = "future", withTime = false, defaultTime } = options;
  if (!isPlainDate(today)) {
    throw new RangeError(`today is ${JSON.stringify(today)}, not a date such as "2026-12-24"`);
  }
  // Throws for one that is no time, before it ends up in a value.
  if (defaultTime) timeToMinutes(defaultTime);
  const typed = text.trim();
  if (!typed) return [];
  const { hourCycle = hourCycleOf(locale) } = options;
  const settings = { ...options, bias, hourCycle };
  const context = { today, bias, table: tableOf(locale), weekStartsOn: weekStartOf(locale) };
  const look = withTime ? readDayAndTime : readDay;
  const found = [
    ...ownReading(typed, settings),
    ...(typed.length > LONGEST ? [] : look(typed, settings, context)),
  ];
  const style: FormatDateOptions = {
    locale,
    dateStyle: "full",
    ...(withTime && { timeStyle: "short", hourCycle }),
  };
  return found
    .filter(({ value }, i) => found.findIndex((other) => other.value === value) === i)
    .slice(0, MOST)
    .map(({ value, kind }) => ({ value, label: formatDate(value, style), kind }));
}
