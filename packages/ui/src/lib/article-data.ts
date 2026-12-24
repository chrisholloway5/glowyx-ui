import { countText } from "./count-text.js";
import { type FormatDateOptions, formatDate } from "./date-format.js";
import { isPlainDate, localeOf, type PlainDate } from "./date-utils.js";

/** What an article is about. */
export interface Topic {
  id: string;
  name: string;
  /** The page with everything about it. */
  href: string;
}

export interface Author {
  id: string;
  name: string;
  /** What they do: "Boat builder". */
  role?: string | undefined;
  /** A few sentences about them. */
  text?: string | undefined;
  /** The address of a portrait. */
  picture?: string | undefined;
  /** The page with everything they wrote. */
  href?: string | undefined;
  /** Where else they are to be found. */
  links?: readonly { label: string; href: string }[] | undefined;
}

/**
 * An article as every blog template reads it, so that a list can be swapped for a grid without
 * touching the data.
 */
export interface Article {
  id: string;
  href: string;
  title: string;
  summary: string;
  topics: readonly Topic[];
  authors: readonly Author[];
  /**
   * A day, "2026-03-01", which is the same day everywhere, or a moment, "2026-03-01T22:30:00Z". A
   * moment without a zone is in the site's.
   */
  published: string;
  /** The same for the last real change. */
  updated?: string | undefined;
  /** How many words it has, for `readingMinutes`. */
  words?: number | undefined;
  picture?: string | undefined;
  /** What the picture shows. Leave it out for one that says nothing the title doesn't. */
  pictureAlt?: string | undefined;
  /** What one gets: something to read, to watch or to hear. Default "article". */
  kind?: "article" | "film" | "sound" | undefined;
  /** One that the site puts first. */
  featured?: boolean | undefined;
  /** Set when it is one of several parts. `part` counts from 1. */
  series?: { id: string; title: string; part: number; parts: number } | undefined;
}

/** Where and for whom dates and titles are written. The same on a server and in every browser. */
export interface ArticleOptions {
  /** The language of titles and dates. Default "en-US", never the machine's own. */
  locale?: Intl.LocalesArgument | undefined;
  /** The site's zone, such as "Europe/Vienna": a moment is on another day elsewhere. Default "UTC", never the machine's own. */
  timeZone?: string | undefined;
}

export interface ArticleGroup<T extends Article = Article> {
  /** "2026", "2026-03" or "W", for addresses and React. "" for articles whose date can't be read. */
  key: string;
  /** What to write above it: "March 2026". */
  label: string;
  articles: T[];
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

const clocks = new Map<string, Intl.DateTimeFormat>();

/** What a clock on the wall says in the zone, as milliseconds since 1970 if that were UTC. */
function wallClock(moment: number, timeZone: string): number {
  let clock = clocks.get(timeZone);
  if (!clock) {
    clock = new Intl.DateTimeFormat("en-US", {
      calendar: "gregory",
      numberingSystem: "latn",
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    clocks.set(timeZone, clock);
  }
  const part: Record<string, number> = {};
  for (const { type, value } of clock.formatToParts(moment)) part[type] = Number(value);
  const { year = 0, month = 1, day = 1, hour = 0, minute = 0, second = 0 } = part;
  const fraction = ((moment % 1000) + 1000) % 1000;
  return Date.UTC(year, month - 1, day, hour, minute, second) + fraction;
}

interface When {
  day: PlainDate;
  /** Milliseconds since 1970. A day alone counts from its first minute. */
  moment: number;
}

const isoDate = /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d(?::\d\d(?:\.\d+)?)?)(Z|[+-]\d\d:?\d\d)?)?$/i;

/** Reads the date of an article. What it can't read is an error where people build, and nothing where people read. */
function readWhen(text: string, timeZone: string): When | undefined {
  const [, day, time = "00:00", zone] = isoDate.exec(text) ?? [];
  if (isPlainDate(day)) {
    const offset = zone?.toUpperCase().replace(/^([+-]\d\d)(\d\d)$/, "$1:$2") ?? "Z";
    const read = Date.parse(`${day}T${time}${offset}`);
    if (!Number.isNaN(read)) {
      if (zone) {
        return {
          day: new Date(wallClock(read, timeZone)).toISOString().slice(0, 10),
          moment: read,
        };
      }
      // The clock on the wall is known and the moment isn't. The first guess may be on the other
      // side of a change of the clocks, the second isn't.
      const guess = read - (wallClock(read, timeZone) - read);
      return { day, moment: read - (wallClock(guess, timeZone) - guess) };
    }
  }
  if (inDevelopment()) {
    // Readers of front matter make a Date of it, which looks right in print.
    const given = typeof text === "string" ? JSON.stringify(text) : `of type ${typeof text}`;
    throw new RangeError(
      `An article's date is a text such as "2026-03-01" or "2026-03-01T22:30:00Z", not ${given}`,
    );
  }
  return undefined;
}

/**
 * The day of an article's date on the site's calendar: the text for `<time dateTime>`. "" for one
 * that can't be read, which throws in development.
 */
export function articleDay(
  date: string,
  { timeZone = "UTC" }: ArticleOptions = {},
): PlainDate | "" {
  return readWhen(date, timeZone)?.day ?? "";
}

/**
 * Writes that day: "Mar 1, 2026", or as `dateStyle` and `parts` say. "" for one that can't be read,
 * and never "Invalid Date".
 */
export function formatArticleDate(
  date: string,
  {
    locale = "en-US",
    timeZone,
    ...format
  }: ArticleOptions & Pick<FormatDateOptions, "dateStyle" | "parts"> = {},
): string {
  const day = articleDay(date, { timeZone });
  return day && formatDate(day, { ...format, locale });
}

/** Chinese and Japanese are read by the character, and each of theirs counts here. */
const characters = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu;

/** The start and the end of code in Markdown and in HTML. */
const codeEdge = /^[ \t]*(?:\x60{3}|~{3}).*$|<\/?pre\b[^<>]*>/gim;

/** How long a piece of text takes, in minutes. */
function minutesOf(text: string, lang: Intl.LocalesArgument): number {
  const plain = text
    .replace(/<\/?[a-z][^<>]*>/gi, " ")
    // The address of a link in Markdown.
    .replace(/\]\([^()\s]*\)/g, "] ");
  let count = 0;
  const rest = plain.replace(characters, () => {
    count++;
    return " ";
  });
  return count / 500 + countText(rest, "words", lang) / 230;
}

export interface ReadingMinutesOptions {
  /** The language of the text. It matters for Thai, Lao, Khmer and Burmese, whose words have no spaces between them. */
  lang?: Intl.LocalesArgument | undefined;
}

/**
 * How many whole minutes it takes to read a text, or so many words: at least 1. It counts 230 words
 * a minute, or 500 characters of Chinese and Japanese, and code half. The text may be plain,
 * Markdown or HTML.
 *
 * Work it out once, where the text is, and hand on the number: engines differ over a word now and
 * then, and a page would write another minute than its server.
 */
export function readingMinutes(
  textOrWords: string | number,
  { lang }: ReadingMinutesOptions = {},
): number {
  let minutes = 0;
  if (typeof textOrWords === "number") minutes = textOrWords / 230;
  else {
    // Every other piece stands between two edges, and is code.
    for (const [i, piece] of textOrWords.split(codeEdge).entries()) {
      minutes += minutesOf(piece, lang) / (i % 2 ? 2 : 1);
    }
  }
  return Number.isFinite(minutes) ? Math.max(1, Math.round(minutes)) : 1;
}

/** Without the quotation mark or bracket in front, which nobody looks a title up by. */
const bareTitle = (title: string) => title.replace(/^[^\p{L}\p{N}]+/u, "");

/**
 * The articles in another order, as a new list. Those of the same date or title keep the order they
 * came in. Titles go by the language's alphabet, and part 10 comes after part 9.
 */
export function sortArticles<T extends Article>(
  articles: readonly T[],
  order: "newest" | "oldest" | "title" = "newest",
  { locale = "en-US", timeZone = "UTC" }: ArticleOptions = {},
): T[] {
  if (order === "title") {
    const collator = new Intl.Collator(locale, { numeric: true });
    return articles
      .map((article) => ({ article, title: bareTitle(article.title) }))
      .sort((a, b) => collator.compare(a.title, b.title))
      .map(({ article }) => article);
  }
  const newest = order === "newest";
  // One without a date that can be read is the last in both orders.
  const none = newest ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
  return articles
    .map((article) => ({ article, moment: readWhen(article.published, timeZone)?.moment ?? none }))
    .sort(({ moment: a }, { moment: b }) => (a === b ? 0 : a < b === newest ? 1 : -1))
    .map(({ article }) => article);
}

/** The letter a title stands under in the language's alphabet: É is E in French, and Å is no A in Danish. */
function letterOf(title: string, locale: Intl.LocalesArgument, collator: Intl.Collator): string {
  const first = bareTitle(title).normalize("NFC").charAt(0);
  if (!/\p{L}/u.test(first)) return "#";
  const letter = first.toLocaleUpperCase(localeOf(locale).toString()).charAt(0);
  const plain = letter.normalize("NFD").charAt(0);
  return collator.compare(letter, plain) === 0 ? plain : letter;
}

/**
 * The articles by the year or the month they were published in, on the site's calendar, or by the
 * first letter of their title. The groups and what is in them keep the order of the list, so sort it
 * first. "#" holds the titles that begin with no letter; articles without a date that can be read
 * are the last group, under "".
 */
export function groupArticles<T extends Article>(
  articles: readonly T[],
  by: "year" | "month" | "letter",
  { locale = "en-US", timeZone = "UTC" }: ArticleOptions = {},
): ArticleGroup<T>[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base" });
  const groups = new Map<string, ArticleGroup<T>>();
  for (const article of articles) {
    const day = by === "letter" ? "" : articleDay(article.published, { timeZone });
    const key =
      by === "letter"
        ? letterOf(article.title, locale, collator)
        : day.slice(0, by === "year" ? 4 : 7);
    let group = groups.get(key);
    if (!group) {
      const label =
        by === "letter" || !day
          ? key
          : by === "year"
            ? formatDate(day, { locale, parts: { year: "numeric" } })
            : formatDate(key, { locale, dateStyle: "long" });
      group = { key, label, articles: [] };
      groups.set(key, group);
    }
    group.articles.push(article);
  }
  const all = [...groups.values()];
  return [...all.filter(({ key }) => key), ...all.filter(({ key }) => !key)];
}

/**
 * What to read after `article`: those that share the most topics with it, then those of its series,
 * then the nearest in time. Fewer than `count` rather than one that has nothing to do with it.
 */
export function relatedArticles<T extends Article>(
  article: Article,
  articles: readonly T[],
  count = 3,
  { timeZone = "UTC" }: ArticleOptions = {},
): T[] {
  const momentOf = ({ published }: Article) =>
    readWhen(published, timeZone)?.moment ?? Number.POSITIVE_INFINITY;
  const topics = new Set(article.topics.map(({ id }) => id));
  const own = momentOf(article);
  return articles
    .filter(({ id }) => id !== article.id)
    .map((other) => ({
      other,
      shared: new Set(other.topics.map(({ id }) => id).filter((id) => topics.has(id))).size,
      series: Number(article.series !== undefined && other.series?.id === article.series.id),
    }))
    .filter(({ shared, series }) => shared + series > 0)
    .map((scored) => {
      const away = Math.abs(momentOf(scored.other) - own);
      return { ...scored, away: Number.isFinite(away) ? away : Number.MAX_VALUE };
    })
    .sort((a, b) => b.shared - a.shared || b.series - a.series || a.away - b.away)
    .slice(0, Math.max(0, count))
    .map(({ other }) => other);
}

/**
 * The articles published just before and just after this one, whatever the order of the list. `null`
 * where there is none.
 */
export function neighbours<T extends Article>(
  article: Article,
  articles: readonly T[],
  options?: ArticleOptions,
): { previous: T | null; next: T | null } {
  const isOwn = ({ id }: Article) => id === article.id;
  // It is looked for by its id. One that isn't in the list, a draft perhaps, has its place by its date.
  const all: readonly Article[] = articles.some(isOwn) ? articles : [...articles, article];
  const inOrder = sortArticles(all, "oldest", options);
  const at = inOrder.findIndex(isOwn);
  // Every one but `article` came out of `articles`.
  return {
    previous: (inOrder[at - 1] as T | undefined) ?? null,
    next: (inOrder[at + 1] as T | undefined) ?? null,
  };
}
