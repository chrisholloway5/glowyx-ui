import { isPlainDate } from "./date-utils.js";

/** Who wrote something. */
export interface FeedAuthor {
  name: string;
  url?: string | undefined;
  email?: string | undefined;
}

/** A day ("2026-03-01"), a moment ("2026-03-01T14:30:00+01:00"), a `Date` or milliseconds. Without a zone it is UTC. */
export type FeedDate = string | number | Date;

export interface FeedEntry {
  /**
   * Its name for ever, by which a reader knows whether it has seen the entry. So never the title or
   * an address that may change: "3.2", or a UUID.
   */
  id: string;
  /** Its page. One that starts with "/" is made whole. */
  url: string;
  title: string;
  /** The last change worth telling. */
  updated: FeedDate;
  published?: FeedDate | undefined;
  /** One or two sentences, as plain text. */
  summary?: string | undefined;
  /** The whole entry, as finished HTML. Its links and pictures may be relative to `url`. */
  html?: string | undefined;
  /** What it is about: "New", "Repairs". */
  categories?: readonly string[] | undefined;
}

export interface FeedOptions {
  title: string;
  /** The page that the feed belongs to, whole: "https://quillfen.example/changelog". */
  url: string;
  /**
   * Where the feed itself is served: "https://quillfen.example/changelog/feed.xml". Entries whose id is no
   * address are named after it, so readers take them all for new ones when it changes.
   */
  feedUrl: string;
  /** Default: that of the entry changed last. */
  updated?: FeedDate | undefined;
  /** Default: the feed's title, since a feed needs somebody. */
  author?: string | FeedAuthor | undefined;
  /** The language of the texts: "en-GB". */
  lang?: string | undefined;
  /** In any order. Give the newest twenty or so, not all there ever were. */
  entries: readonly FeedEntry[];
}

/** All that XML 1.0 can't hold in any form: control characters, half pairs and two that are no characters. */
const forbidden = /[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu;

const escapes: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
};

const xml = (text: string) =>
  text.replace(forbidden, "").replace(/[&<>"]/g, (sign) => escapes[sign] ?? sign);

const datePattern =
  /^(\d{4}-\d\d-\d\d)(?:[T ](\d\d:\d\d(?::\d\d(?:\.\d+)?)?)(Z|[+-]\d\d:?\d\d)?)?$/i;

/** The moment in milliseconds. `whose` names it in the error. */
function momentOf(date: FeedDate, whose: string): number {
  let ms = Number.NaN;
  if (typeof date === "string") {
    const [, day, time = "00:00", zone = "Z"] = datePattern.exec(date) ?? [];
    const offset = zone.toUpperCase().replace(/^([+-]\d\d)(\d\d)$/, "$1:$2");
    if (isPlainDate(day)) ms = Date.parse(`${day}T${time}${offset}`);
  } else if (date !== null && date !== undefined) ms = Number(date);
  if (Number.isNaN(new Date(ms).getTime())) {
    const given = date instanceof Date ? "an invalid Date" : JSON.stringify(date);
    throw new RangeError(
      `The date of ${whose} can't be ${given}. Write it like "2026-03-01" or "2026-03-01T14:30:00Z".`,
    );
  }
  return ms;
}

/** In UTC, to the second. */
const stamp = (ms: number) => `${new Date(ms).toISOString().slice(0, 19)}Z`;

/** The whole address. One with a scheme stays letter for letter, and so does one that nobody can read. */
function whole(address: string, base: string): string {
  if (/^[a-z][a-z\d+.-]*:/i.test(address)) return address;
  try {
    return new URL(address, base).href;
  } catch {
    return address;
  }
}

/** A tag with its attributes, in which a ">" may stand between quotation marks. */
const tag = /<[a-z](?:[^"'>]|"[^"]*"|'[^']*')*>/gi;
/** With what stands before the name: another attribute's text, which may look like an address, goes by whole. */
const attribute = /(\s)([^\s"'<>/=]+)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"'<>=`]+)/g;
const addresses = /^(?:href|src|poster|cite|srcset)$/i;

/** Makes the addresses in the tags whole, and leaves the text between them alone, code samples too. */
function wholeHtml(html: string, base: string): string {
  return html.replace(tag, (found) =>
    found.replace(attribute, (all, space: string, name: string, equals: string, given: string) => {
      if (!addresses.test(name)) return all;
      // Tools that make HTML small leave the quotation marks out.
      const bare = !/^["']/.test(given);
      const mark = bare ? '"' : given.charAt(0);
      const value = bare ? given : given.slice(1, -1).trim();
      const made = /srcset/i.test(name)
        ? value.replace(
            /(^|,)(\s*)([^\s,](?:\S*[^\s,])?)/g,
            (_, comma: string, gap: string, address: string) => comma + gap + whole(address, base),
          )
        : whole(value, base);
      return (
        space +
        name +
        equals +
        mark +
        made.replaceAll(mark, mark === '"' ? "&quot;" : "&#39;") +
        mark
      );
    }),
  );
}

const element = (name: string, text: string | undefined, attributes = "") =>
  text ? `<${name}${attributes}>${xml(text)}</${name}>` : "";

/**
 * An Atom feed as a text, to serve as `application/atom+xml; charset=utf-8` or to write to a file at
 * build time. The newest entry stands first. A date that can't be read and an id given twice are errors.
 * It takes finished HTML and turns no Markdown into any, and it isn't for podcasts, whose apps want RSS.
 *
 * ```ts
 * // app/changelog/feed.xml/route.ts, in Next.js
 * export const dynamic = "force-static";
 * export function GET() {
 *   const feed = toAtom({
 *     title: "Quillfen: what is new",
 *     url: "https://quillfen.example/changelog",
 *     feedUrl: "https://quillfen.example/changelog/feed.xml",
 *     entries: releases.map(({ version, title, day, html }) => ({
 *       id: version, url: `/changelog#${version}`, title, updated: day, html,
 *     })),
 *   });
 *   return new Response(feed, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
 * }
 * ```
 *
 * Link to it in the page's text, "Follow by feed", and in the head:
 * `<link rel="alternate" type="application/atom+xml" href="/changelog/feed.xml" title="…">`.
 */
export function toAtom({
  title,
  url,
  feedUrl,
  updated,
  author = title,
  lang,
  entries,
}: FeedOptions): string {
  const by: FeedAuthor = typeof author === "string" ? { name: author } : author;
  const ids = new Set<string>();
  const read = entries.map((entry) => {
    const whose = `the entry "${entry.id}"`;
    if (ids.has(entry.id)) {
      throw new Error(
        `Two entries of the feed have the id "${entry.id}": readers would show only one.`,
      );
    }
    ids.add(entry.id);
    const changed = momentOf(entry.updated, whose);
    const published = entry.published === undefined ? undefined : momentOf(entry.published, whose);
    return { entry, changed, published };
  });
  // By the day it came out, so that a repaired entry stays where it was.
  read.sort((a, b) => (b.published ?? b.changed) - (a.published ?? a.changed));
  const newest =
    updated === undefined
      ? read.reduce((latest, { changed }) => Math.max(latest, changed), 0)
      : momentOf(updated, "the feed");

  const items = read.map(({ entry, changed, published }) => {
    const page = whole(entry.url, url);
    // An id has to be an address of some kind. One of yours gets the feed's in front.
    const id = /^[a-z][a-z\d+.-]*:\S+$/i.test(entry.id)
      ? entry.id
      : `${feedUrl}#${encodeURIComponent(entry.id.replace(forbidden, ""))}`;
    return [
      "  <entry>",
      element("id", id),
      // The title has to be there, even an empty one.
      `<title>${xml(entry.title)}</title>`,
      `<link rel="alternate" type="text/html" href="${xml(page)}"/>`,
      element("updated", stamp(changed)),
      element("published", published === undefined ? undefined : stamp(published)),
      ...(entry.categories ?? []).map((category) => `<category term="${xml(category)}"/>`),
      element("summary", entry.summary),
      element("content", entry.html && wholeHtml(entry.html, page), ' type="html"'),
    ]
      .filter(Boolean)
      .join("\n    ")
      .concat("\n  </entry>");
  });

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    `<feed xmlns="http://www.w3.org/2005/Atom"${lang ? ` xml:lang="${xml(lang)}"` : ""}>`,
    `  ${element("id", feedUrl)}`,
    `  <title>${xml(title)}</title>`,
    `  <link rel="self" type="application/atom+xml" href="${xml(feedUrl)}"/>`,
    `  <link rel="alternate" type="text/html" href="${xml(url)}"/>`,
    `  ${element("updated", stamp(newest))}`,
    `  <author>${element("name", by.name)}${element("uri", by.url && whole(by.url, url))}${element("email", by.email)}</author>`,
    ...items,
    "</feed>",
    "",
  ].join("\n");
}
