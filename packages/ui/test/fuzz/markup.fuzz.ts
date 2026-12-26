// @vitest-environment jsdom
/** Markdown, captions, typed prose and what is written into a page or a feed. */
import * as fc from "fast-check";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect } from "vitest";
import { StructuredData } from "../../src/components/ui/structured-data.js";
import { completeMarkdown, splitMarkdownBlocks } from "../../src/lib/complete-markdown.js";
import { toAtom } from "../../src/lib/feed-xml.js";
import {
  cookieText,
  decodeRemembered,
  encodeRemembered,
  rememberedScript,
} from "../../src/lib/remembered.js";
import { noOrphan, tidyText } from "../../src/lib/tidy-text.js";
import { parseVtt, thumbnailAt } from "../../src/lib/webvtt.js";
import { anyText, holds, reads, textOf } from "./fuzz.js";

const markdown = [
  ..."*_~`[]()<>!|#-+>$\\:=^ \n\ta1.",
  ...[
    "**",
    "```",
    "~~~",
    "    ",
    "\n\n",
    "1. ",
    "- ",
    "> ",
    "[a]: ",
    "[^1]",
    "![",
    "](",
    "$$",
    "\\[",
  ],
  ...["<!--", "-->", "<div>", "</div>", "<pre>", "https://", "| ", "---", "- [ ] ", "\r\n"],
];
reads("splitMarkdownBlocks", markdown, (text) => {
  if (splitMarkdownBlocks(text).join("") !== text) throw new Error("The pieces aren't the text.");
});
holds(
  "splitMarkdownBlocks goes on from the last answer as if it began anew",
  [textOf(markdown), textOf(markdown), textOf(markdown)],
  (one, two, three) => {
    const first = splitMarkdownBlocks(one);
    const second = splitMarkdownBlocks(one + two, first);
    expect(second).toEqual(splitMarkdownBlocks(one + two));
    expect(splitMarkdownBlocks(one + two + three, second)).toEqual(
      splitMarkdownBlocks(one + two + three),
    );
  },
);
reads("completeMarkdown", markdown, completeMarkdown);
/** Some words with a mark on both sides, or with an address behind them. */
const marked = fc
  .tuple(
    fc.constantFrom("", "*", "**", "~~", "`", "["),
    fc.array(fc.constantFrom("a", "word", "10", "é", "it's"), { minLength: 1, maxLength: 3 }),
  )
  .map(([mark, words]) =>
    mark === "[" ? `[${words.join(" ")}](https://a.b/c_d)` : mark + words.join(" ") + mark,
  );
holds(
  "completeMarkdown shows the words that have arrived, with every mark closed",
  [fc.array(marked, { minLength: 1, maxLength: 4 }), fc.nat()],
  (pieces, cut) => {
    const whole = pieces.join(" ");
    expect(completeMarkdown(whole)).toBe(whole);
    const arrived = whole.slice(0, 1 + (cut % whole.length));
    const completed = completeMarkdown(arrived);
    const words = (text: string) => text.replace(/\]\([^)]*\)?|[*~`[\]]/g, "").trim();
    expect(words(completed)).toBe(words(arrived));
    for (const mark of ["*", "~", "`"]) expect(completed.split(mark).length % 2).toBe(1);
    // "[1]" is a text as well, and stays as it is.
    if (!arrived.endsWith("]"))
      expect(completed.split("[")).toHaveLength(completed.split("](https://a.b/c_d)").length);
  },
);

const vtt = [
  ..."<>&;:.,- \n\tav/1",
  ...[
    "WEBVTT\n\n",
    "00:01.000",
    " --> ",
    "00:02.000",
    "\n\n",
    "\r\n",
    "<v Ada>",
    "</v>",
    "<00:01.500>",
  ],
  ...["&amp;", "&lt;", "&#x41;", "&#9999999999;", "NOTE", "STYLE", "\ufeff", "1:00:00,000"],
  ...["00:01.000 --> 00:02.000\n", "00:02.000 --> 00:02.000\n"],
];
reads("parseVtt", vtt, (text) => {
  const cues = parseVtt(text);
  expect(new Set(cues.map(({ id }) => id)).size).toBe(cues.length);
  for (const [i, cue] of cues.entries()) {
    expect(cue.start).toBeLessThan(cue.end);
    expect(cue.start).toBeGreaterThanOrEqual(cues[i - 1]?.start ?? 0);
    expect(cue.text).not.toBe("");
  }
});
holds(
  "thumbnailAt gives the picture that began last, until it ends",
  [
    fc.array(fc.tuple(fc.nat(30), fc.integer({ min: 1, max: 9 })), { maxLength: 8 }),
    fc.integer({ min: -1, max: 45 }),
  ],
  (all, seconds) => {
    const cues = all
      .sort(([a], [b]) => a - b)
      .map(([start, length], i) => ({ id: `${i}`, start, end: start + length, text: `${i}.png` }));
    const last = cues.filter(({ start }) => start <= seconds).at(-1);
    expect(thumbnailAt(cues, seconds)?.src).toBe(
      last && seconds < last.end ? last.text : undefined,
    );
  },
);
const time = (ms: number) => new Date(ms).toISOString().slice(11, 23);
holds(
  "parseVtt reads back what a file says",
  [
    fc.array(
      fc.record({
        start: fc.nat(80_000_000),
        length: fc.integer({ min: 1, max: 5_000_000 }),
        text: fc.string({ minLength: 1 }).filter((text) => /\S/.test(text)),
      }),
      { maxLength: 6 },
    ),
  ],
  (cues) => {
    const written = cues.map(({ start, length, text }) => {
      const safe = text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
      return `${time(start)} --> ${time(start + length)}\n${safe}`;
    });
    expect(parseVtt(`WEBVTT\n\n${written.join("\n\n")}`)).toEqual(
      cues
        .map(({ start, length, text }, i) => ({
          id: `cue-${i + 1}`,
          start: start / 1000,
          end: (start + length) / 1000,
          text: text.trim(),
        }))
        .sort((a, b) => a.start - b.start),
    );
  },
);

const prose = [
  ..."'\"-. \n`<>/()0a",
  ...[
    "--",
    "...",
    "5'10\"",
    "don't",
    "https://a.b/",
    "10-12",
    "<b>",
    "\u00a0",
    "'90s",
    "``",
    "x",
    "«",
    "”",
  ],
];
/** What people write: words, with signs around them and dashes between them. No code, tags or addresses. */
const sentence = fc
  .array(
    fc.tuple(
      fc.constantFrom("", "", "", '"', "'", "(", '("', "¿"),
      fc.constantFrom(
        "a",
        "word",
        "it's",
        "'90s",
        "5'10\"",
        "10-12",
        "1",
        "é",
        "L'été",
        "rock 'n' roll",
      ),
      fc.constantFrom(
        "",
        "",
        "",
        '"',
        "'",
        ")",
        ",",
        ".",
        "?",
        "!",
        "...",
        ',"',
        '."',
        '")',
        ";",
        " :",
      ),
      fc.constantFrom(" ", " ", " ", " -- ", "--", " --", "-- ", "\n", "\n\n"),
    ),
    { minLength: 1, maxLength: 8 },
  )
  .map((words) => words.flat().join(""));
for (const locale of ["en", "de", "fr", "es", "pl"]) {
  reads(`tidyText in ${locale}`, prose, (text) => tidyText(text, { locale }));
  holds(`tidyText in ${locale} changes nothing more the second time`, [sentence], (text) => {
    const once = tidyText(text, { locale });
    expect(tidyText(once, { locale })).toBe(once);
  });
}
/**
 * What people type, and what is printed for it. No piece says anything about the one beside it: the
 * range has words around it, since two numbers in a row can be one of a phone.
 */
const always = [
  "word",
  "a-b",
  "2026-12-26",
  "`it's`",
  "https://a.b/it's",
  '<b title="it\'s">',
  "a.txt",
];
const printed: Record<string, [typed: string, tidy: string][]> = {
  en: [
    ['"word"', "“word”"],
    ["it's", "it’s"],
    ["'90s", "’90s"],
    ["5'10\"", "5′10″"],
    ["p. 10-12 f.", "p. 10–12 f."],
    ["wait...", "wait…"],
    ["a -- b", "a—b"],
    ['("so")', "(“so”)"],
    ["\"He said 'no'\"", "“He said ‘no’”"],
    ["'yes',", "‘yes’,"],
  ],
  de: [
    ['"Wort"', "„Wort“"],
    ["geht's", "geht’s"],
    ["p. 10-12 f.", "p. 10–12 f."],
    ["wart...", "wart…"],
    ["a -- b", "a\u00a0– b"],
    ["\"Er sagt 'nein'\"", "„Er sagt ‚nein‘“"],
  ],
  es: [
    ['"sol"', "«sol»"],
    ["p. 10-12 f.", "p. 10–12 f."],
    ["a -- b -- c", "a —b— c"],
    ['¿"qué"?', "¿«qué»?"],
  ],
};
for (const [locale, pairs] of Object.entries(printed)) {
  const pair = fc.constantFrom(...pairs, ...always.map((text) => [text, text] as const));
  holds(
    `tidyText in ${locale} puts the right sign for each that was typed`,
    [fc.array(pair, { minLength: 1, maxLength: 6 }), fc.constantFrom(" ", "\n")],
    (all, between) => {
      const [typed = "", tidy] = [0, 1].map((side) => all.map((one) => one[side]).join(between));
      expect(tidyText(typed, { locale })).toBe(tidy);
    },
  );
}
reads("noOrphan", prose, (text) => {
  const tied = noOrphan(text);
  const words = (all: string) => all.replace(/\s+/g, " ");
  expect(words(tied)).toBe(words(text));
  expect(noOrphan(tied)).toBe(tied);
});

const text = anyText().filter((all) => /\S/.test(all));
holds(
  "toAtom writes XML that says what it was given",
  [text, fc.array(fc.tuple(text, anyText(), anyText()), { maxLength: 4 })],
  (title, entries) => {
    const feed = toAtom({
      title,
      url: "https://a.example/",
      feedUrl: "https://a.example/feed.xml",
      updated: "2026-12-26",
      entries: entries.map(([name, summary, html], i) => ({
        id: `entry-${i}`,
        url: `/entry-${i}?a=1&b="2"`,
        title: name,
        updated: "2026-12-26",
        summary,
        html,
      })),
    });
    const page = new DOMParser().parseFromString(feed, "application/xml");
    expect(page.querySelector("parsererror")).toBeNull();
    expect(page.querySelectorAll("entry")).toHaveLength(entries.length);
  },
);
/** An attribute with any marks around it, or with none, and signs in it that mean something elsewhere. */
const attribute = fc
  .tuple(
    fc.constantFrom("href", "SRC", "title", "data-src", "alt", "cite"),
    fc.constantFrom('"', "'", ""),
    textOf(["/a", "b", "?c=1", "#d", "&amp;", "https://e.f", "..", "mailto:g"], 4),
    fc.constantFrom("", ">", "/>", " src=x ", "'", '"'),
  )
  .map(([name, mark, value, extra]) => {
    const inside = `${value}${extra}`.replaceAll(mark || /[\s"'<>=`]/g, "");
    return inside || mark ? `${name}=${mark}${inside}${mark}` : name;
  });
const html = fc
  .array(
    fc.oneof(
      fc.constantFrom("a", " ", 'href="/b"', "&lt;a href='/c'&gt;", "</a>", "<br>", "<!-- c -->"),
      fc
        .tuple(fc.constantFrom("a", "IMG", "code"), fc.array(attribute, { maxLength: 3 }))
        .map(([name, all]) => `<${[name, ...all].join(" ")} >`),
    ),
    { maxLength: 6 },
  )
  .map((all) => all.join(""))
  // XML can't hold these signs, and they are left out.
  .filter((text) => !/[\p{Cc}\p{Cs}\ufffe\uffff]/u.test(text));
holds(
  "toAtom makes the addresses of an entry whole, and changes nothing else in it",
  [html],
  (html) => {
    const base = "https://a.example/b/";
    const feed = toAtom({
      title: "News",
      url: "https://a.example/",
      feedUrl: "https://a.example/feed.xml",
      entries: [{ id: "1", url: base, title: "One", updated: "2026-12-26", html }],
    });
    const entry = new DOMParser().parseFromString(feed, "application/xml").querySelector("content");
    const [given, made] = [html, entry?.textContent ?? ""].map((text) => {
      const { body } = new DOMParser().parseFromString(text, "text/html");
      for (const element of body.querySelectorAll("*")) {
        for (const { name, value } of [...element.attributes]) {
          if (!["href", "src", "cite"].includes(name)) continue;
          const isAddress = URL.canParse(value, base);
          element.setAttribute(name, isAddress ? new URL(value, base).href : value.trim());
        }
      }
      return body.innerHTML;
    });
    expect(made).toBe(given);
  },
);

/** With these a text could end the script that it stands in, or keep it from ending where it should. */
const ends = [
  "</script>",
  "</script ",
  "</SCRIPT/",
  "<script>",
  "<script ",
  "<!--",
  "-->",
  ">",
  "/",
];
/** What the browser finds in a page with this script in its head. */
const pageWith = (html: string) =>
  new DOMParser().parseFromString(
    `<head>${html}<title>after</title></head><body></body>`,
    "text/html",
  );
holds(
  "StructuredData can't end its script, and says what it was given",
  [
    fc.array(
      fc.dictionary(textOf(["a", "@type", ...ends]), textOf(["a", "&lt;", "\u2028", ...ends])),
      { minLength: 1, maxLength: 3 },
    ),
  ],
  (data) => {
    const page = pageWith(renderToStaticMarkup(createElement(StructuredData, { data })));
    expect(page.title).toBe("after");
    expect(page.body.childElementCount).toBe(0);
    for (const script of page.querySelectorAll("script")) {
      const read = JSON.stringify(JSON.parse(script.textContent ?? ""));
      for (const fact of data)
        for (const [key, value] of Object.entries(fact))
          if (value.trim() && !key.startsWith("@")) expect(read).toContain(JSON.stringify(value));
    }
  },
  { runs: 60 },
);
holds(
  "rememberedScript can't end its script either",
  [
    fc.array(
      fc.record({
        key: textOf(["a", "'", '"', "\\", ...ends]),
        version: textOf(["1", ...ends]),
      }),
      { maxLength: 3 },
    ),
  ],
  (keys) => {
    const page = pageWith(`<script>${rememberedScript(keys)}</script>`);
    expect(page.title).toBe("after");
    expect(page.querySelector("script")?.textContent).toBe(rememberedScript(keys));
    new Function(rememberedScript(keys));
  },
  { runs: 60 },
);
holds(
  "what is remembered in a cookie comes back",
  [
    fc.jsonValue({ stringUnit: "binary" }),
    fc.string({ unit: fc.constantFrom("a", "é", "=", ";", " ", "%", ","), minLength: 1 }),
    anyText(8),
  ],
  (value, key, version) => {
    const cookie = `${encodeURIComponent(key)}=${encodeURIComponent(encodeRemembered(value, version))}`;
    const read = cookieText(`x=1; ${cookie}; y=2`, key);
    expect(decodeRemembered(read, { version, days: 1 })).toEqual(JSON.parse(JSON.stringify(value)));
    expect(decodeRemembered(read, { version: `${version}x`, days: 1 })).toBeUndefined();
    const old = JSON.stringify({ value, version, at: Date.now() - 2 * 86_400_000 });
    expect(decodeRemembered(old, { version, days: 1 })).toBeUndefined();
  },
);
