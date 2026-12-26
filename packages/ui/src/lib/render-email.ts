/**
 * Writes a mail out of React elements: a whole HTML document that mail programs understand, and the
 * same mail as text. For a server, a script or a test.
 */
import type { ReactElement } from "react";
import { contrastRatio, parseColor } from "./color-math.js";

export interface RenderedEmail {
  /** The whole document, from its doctype to the end. */
  html: string;
  /** The same mail as plain text, for programs that show no HTML. Send both. */
  text: string;
  /** What would go wrong, a sentence for each: an address without its site, a colour that is hard to read. */
  problems: string[];
}

type Attributes = Map<string, string>;
type Direction = "ltr" | "rtl";

/** Gmail shows no more of a mail than this and ends it with a link to the rest. */
const GMAIL_CUTS_AT = 102 * 1024;

/** An element that isn't closed yet. */
interface Open {
  /** What comes after its end. */
  after: string;
  dir: Direction;
  /** The text version has nothing of what is in it. */
  silent: boolean;
  /** Whether the table around it only places things. */
  layout: boolean;
  done?: () => void;
}

const pieces = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:[^>"]|"[^"]*")*)>|[^<]+/gi;
const attribute = /([^\s=/"]+)(?:="([^"]*)")?/g;
/** One declaration of a style: a semicolon between quotation marks or brackets doesn't end it. */
const declaration = /(?:[^;"'(]|"[^"]*"|'[^']*'|\((?:[^()]|\([^()]*\))*\))+/g;
const empty = new Set(["area", "br", "col", "hr", "img", "input", "link", "meta", "wbr"]);

const signs: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', nbsp: "\u00a0" };
const decode = (text: string) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, number, name) =>
    name ? (signs[name] ?? whole) : String.fromCodePoint(hex ? Number.parseInt(hex, 16) : +number),
  );
const encode = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const write = (attributes: Attributes) =>
  [...attributes].map(([name, value]) => ` ${name}="${encode(value)}"`).join("");

/** What the frame says about each variable, by day and by night. */
function valuesOf(style: string): Map<string, readonly [light: string, dark: string]> {
  const values = new Map<string, readonly [string, string]>();
  for (const [text] of style.matchAll(declaration)) {
    const [, name, value] = /^\s*(--glowyx-email-[\w-]+):([\s\S]*)$/.exec(text) ?? [];
    if (!name || value === undefined) continue;
    const both = /^var\(--glowyx-if-light, (.*)\) var\(--glowyx-if-dark, (.*)\)$/.exec(value);
    values.set(name, both ? [both[1] ?? "", both[2] ?? ""] : [value, value]);
  }
  return values;
}

/** Many programs know left and right only. */
function withSides(text: string, dir: Direction): string {
  const side = (at: string) => ((at === "start") === (dir === "ltr") ? "left" : "right");
  return text
    .replace(/^(margin|padding|border)-inline-(start|end)/, (_, what, at) => `${what}-${side(at)}`)
    .replace(/^text-align:(start|end)$/, (_, at) => `text-align:${side(at)}`);
}

/** Tables for Outlook on Windows, which knows no max-width and puts no boxes beside each other. */
function forOutlook(what: string): readonly [before: string, after: string] {
  // It shows a picture that has display:none.
  if (what === "none") return ["<!--[if !mso]><!-->", "<!--<![endif]-->"];
  const [, kind, width] = /^(box|row|cell)(?::(\d+))?$/.exec(what) ?? [];
  if (!kind) return ["", ""];
  const wide = width ? ` width="${width}"` : "";
  const table = `<table role="presentation" align="center"${wide} cellpadding="0" cellspacing="0" border="0"><tr>`;
  const [open, close] = {
    box: [`${table}<td>`, "</td></tr></table>"],
    row: [table, "</tr></table>"],
    cell: [`<td valign="top"${wide}>`, "</td>"],
  }[kind as "box" | "row" | "cell"] as [string, string];
  return [`<!--[if mso]>${open}<![endif]-->`, `<!--[if mso]>${close}<![endif]-->`];
}

/** Writes the text version while the mail goes by. */
function textWriter() {
  let text = "";
  const lists: number[] = [];
  /** Ends the line, and leaves `lines - 1` empty ones. */
  const gap = (lines: number) => {
    text = text.replace(/[ \u00a0]+$/, "");
    if (!text) return;
    const there = /\n*$/.exec(text)?.[0].length ?? 0;
    text += "\n".repeat(Math.max(0, lines - there));
  };
  const add = (words: string) => {
    const line = words.replace(/[ \t\r\n]+/g, " ").replace(/[\u00ad\u200b\u2060\ufeff]/g, "");
    text += !text || /[\s]$/.test(text) ? line.trimStart() : line;
  };
  const space = (tag: string) =>
    /^(p|h[1-6]|blockquote)$/.test(tag)
      ? 2
      : /^[ou]l$/.test(tag)
        ? lists.length > 1
          ? 1
          : 2
        : /^(div|table|tr|li|hr)$/.test(tag)
          ? 1
          : 0;
  return {
    add,
    gap,
    open(tag: string) {
      if (/^[ou]l$/.test(tag)) lists.push(tag === "ol" ? 1 : 0);
      const lines = space(tag);
      if (lines) gap(lines);
      if (tag === "br") text = `${text.trimEnd()}\n`;
      if (tag === "li" && lists.length) {
        const at = lists.length - 1;
        const number = lists[at] ?? 0;
        text += `${"  ".repeat(at)}${number ? `${number}.` : "-"} `;
        if (number) lists[at] = number + 1;
      }
    },
    close(tag: string) {
      const lines = space(tag);
      if (lines) gap(lines);
      if (/^[ou]l$/.test(tag)) lists.pop();
    },
    /** Between two figures of a row. */
    apart() {
      text = `${text.trimEnd()}  `;
    },
    length: () => text.length,
    /** Puts the address behind the words of a link, unless they are the address. */
    link(from: number, href: string) {
      const address = href.replace(/^(mailto|tel):/i, "");
      const words = text.slice(from).trim();
      const bare = (place: string) => place.replace(/^https?:\/\//i, "").replace(/\/$/, "");
      if (bare(words) === bare(address)) return;
      text = `${text.trimEnd()}${words ? ` (${address})` : address}`;
    },
    end: () => (text.trim() ? `${text.replace(/\u00a0/g, " ").trim()}\n` : ""),
  };
}

const runsScript = (address: string) =>
  /^javascript:/i.test(
    Array.from(address)
      .filter((sign) => sign > " ")
      .join(""),
  );

/** What is wrong with an address, for a mail that is read far from your site. */
function addressProblem(address: string, picture: boolean): string | undefined {
  if (runsScript(address)) return `"${address.trim()}" runs a script. It was left out.`;
  if (picture && /^data:/i.test(address)) {
    return "A picture is written into the mail (data:), which Gmail doesn't show. Put it on your site and give its address.";
  }
  return /^[a-z][a-z\d+.-]*:/i.test(address)
    ? undefined
    : `"${address}" leads nowhere in a mail. Write the whole address, with https:// and your site.`;
}

/** Which text stands on what. */
const pairs = [
  ["text", "card"],
  ["text", "background"],
  ["muted", "card"],
  ["muted", "background"],
  ["link", "card"],
  ["link", "background"],
  ["primary-text", "primary"],
] as const;

function contrastProblems(values: ReturnType<typeof valuesOf>, dark: boolean): string[] {
  const found = new Map<string, string>();
  for (const [mode, name] of [[0, "light"] as const, ...(dark ? [[1, "dark"] as const] : [])]) {
    for (const [on, below] of pairs) {
      const [text, ground] = [on, below].map((role) =>
        parseColor(values.get(`--glowyx-email-${role}`)?.[mode] ?? ""),
      );
      const ratio = text && ground ? contrastRatio(text, ground) : 21;
      if (ratio >= 4.5 || found.has(name + on)) continue;
      const [first, second] = [on, below].map((role) =>
        role.replace("primary-text", "primaryText"),
      );
      found.set(
        name + on,
        `${first} on ${second} has a contrast of ${(Math.floor(ratio * 10) / 10).toFixed(1)} in the ${name} colours. Text needs 4.5.`,
      );
    }
  }
  return [...found.values()];
}

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

const told = new Set<string>();

/** Says each problem once while somebody works on the mail, and not to those who run the site. */
function tell(problems: Iterable<string>) {
  try {
    if (process.env.NODE_ENV === "production") return;
  } catch {
    return;
  }
  for (const problem of problems) {
    if (told.has(problem)) continue;
    told.add(problem);
    console.warn(`renderEmail: ${problem}`);
  }
}

/**
 * Writes a mail as mail programs read it: `html` with plain values on every element, `text` for programs
 * without HTML, and `problems` with what would go wrong. The mail is an `EmailFrame` or a component that
 * draws one. It is drawn once, without effects and without waiting for data: load that first.
 *
 * ```tsx
 * const { html, text } = await renderEmail(<OrderMail order={order} />);
 * ```
 */
export async function renderEmail(mail: ReactElement): Promise<RenderedEmail> {
  // Not at the top: a page with one of our buttons mustn't bring a renderer, and a Next.js route
  // refuses a file that names it there.
  const { renderToStaticMarkup } = await import("react-dom/server");
  const markup = renderToStaticMarkup(mail);

  const problems = new Set<string>();
  const words = textWriter();
  /** The class of each declaration that is another one in the dark. */
  const dark = new Map<string, string>();
  const stack: Open[] = [];
  let values: ReturnType<typeof valuesOf> | undefined;
  let frame = { lang: "en", dir: "ltr" as Direction, title: "", mode: "", ground: "" };
  let body = "";
  /** Whether the next cell of a table for figures is the first of its row. */
  let first = true;

  /** One style as it is sent, and the classes for its night. */
  const plain = (style: string, dir: Direction) => {
    const classes: string[] = [];
    const lines = [...style.matchAll(declaration)].flatMap(([text]) => {
      if (/^\s*--glowyx-/.test(text)) return [];
      const [day, night] = ([0, 1] as const).map((mode) =>
        withSides(
          text
            .trim()
            .replace(
              /var\((--glowyx-email-[\w-]+)\)/g,
              (_, name) => values?.get(name)?.[mode] ?? "inherit",
            ),
          dir,
        ),
      ) as [string, string];
      if (day !== night && !/[<>{}]/.test(night)) {
        const name = dark.get(night) ?? `dark-${dark.size + 1}`;
        dark.set(night, name);
        classes.push(name);
      }
      return day === "display:none" ? [day, "mso-hide:all"] : [day];
    });
    return { style: lines.join(";"), classes };
  };

  for (const [piece, closes, name, rest] of markup.matchAll(pieces)) {
    const around = stack.at(-1);
    if (name === undefined) {
      if (!around) continue;
      body += piece;
      if (!piece.startsWith("<!--") && !around.silent) words.add(decode(piece));
      continue;
    }
    const tag = name.toLowerCase();
    if (closes) {
      const ended = stack.pop();
      if (!ended) continue;
      ended.done?.();
      if (!ended.silent) words.close(tag);
      body += `</${tag}>${ended.after}`;
      // What follows the frame isn't part of the mail.
      if (!stack.length) break;
      continue;
    }

    const attributes: Attributes = new Map(
      [...(rest ?? "").matchAll(attribute)].map(([, key = "", value = ""]) => [key, decode(value)]),
    );
    const take = (key: string) => {
      const value = attributes.get(key);
      attributes.delete(key);
      return value;
    };
    if (!around) {
      // React 19 writes hints for pictures in front of all.
      if (!attributes.has("data-email-frame")) continue;
      values = valuesOf(attributes.get("style") ?? "");
      frame = {
        lang: attributes.get("lang") ?? "en",
        dir: attributes.get("dir") === "rtl" ? "rtl" : "ltr",
        title: take("data-email-title") ?? "",
        mode: take("data-email-frame") ?? "",
        ground: "",
      };
    }
    const dir = /^(ltr|rtl)$/.test(attributes.get("dir") ?? "")
      ? (attributes.get("dir") as Direction)
      : (around?.dir ?? "ltr");
    const own = take("data-email-text");
    const said = take("data-email-problem");
    for (const problem of said ? said.split("\n") : []) problems.add(problem);
    const [before, after] = forOutlook(take("data-email-outlook") ?? "");
    for (const key of [...attributes.keys()]) if (key.startsWith("data-")) attributes.delete(key);

    for (const key of ["href", "src"] as const) {
      const address = attributes.get(key);
      if (address === undefined) continue;
      const problem = addressProblem(address, key === "src");
      if (problem) problems.add(problem);
      if (runsScript(address)) attributes.delete(key);
    }
    if (tag === "img" && !attributes.has("alt")) {
      problems.add(
        `The picture "${attributes.get("src")}" has no alt. Say what it shows, or alt="" for decoration.`,
      );
    }

    const style = attributes.get("style");
    if (style !== undefined) {
      const { style: sent, classes } = plain(style, dir);
      attributes.set("style", sent);
      if (classes.length) {
        attributes.set("class", [attributes.get("class"), ...classes].filter(Boolean).join(" "));
      }
      if (!around) {
        frame.ground = `${classes.length ? ` class="${classes.join(" ")}"` : ""} style="margin:0;padding:0;${encode(sent)}"`;
      }
    }

    const silent = around?.silent === true || own !== undefined;
    if (own !== undefined && !around?.silent) {
      if (own) {
        words.open(tag);
        words.add(own);
        words.gap(1);
      }
    } else if (!silent) {
      words.open(tag);
      if (tag === "img") words.add(attributes.get("alt") ?? "");
      if (tag === "tr") first = true;
      if (tag === "td" || tag === "th") {
        if (around?.layout) words.gap(1);
        else if (!first) words.apart();
        first = false;
      }
    }
    body += `${before}<${tag}${write(attributes)}>`;
    if (empty.has(tag)) {
      body += after;
      continue;
    }
    const from = words.length();
    const href = attributes.get("href");
    stack.push({
      after,
      dir,
      silent,
      layout:
        tag === "table" ? attributes.get("role") === "presentation" : (around?.layout ?? false),
      ...(tag === "a" && href && !silent ? { done: () => words.link(from, href) } : {}),
    });
  }

  if (!values) throw new Error("renderEmail needs an EmailFrame around the mail.");

  const both = frame.mode === "both";
  const scheme = both ? "light dark" : frame.mode;
  const night = [...dark].map(([line, name]) => `.${name}{${line}!important}`).join("");
  const html = [
    "<!doctype html>",
    `<html lang="${encode(frame.lang)}" dir="${frame.dir}" xmlns:o="urn:schemas-microsoft-com:office:office">`,
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    `<meta name="color-scheme" content="${scheme}">`,
    `<meta name="supported-color-schemes" content="${scheme}">`,
    // Apple Mail makes links of what looks like a number or a date, in a blue of its own.
    '<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">',
    '<meta name="x-apple-disable-message-reformatting">',
    `<title>${encode(frame.title)}</title>`,
    "<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->",
    `<style>:root{color-scheme:${scheme}}${night && `@media (prefers-color-scheme:dark){${night}}`}</style>`,
    "</head>",
    `<body${frame.ground}>`,
    body,
    "</body>",
    "</html>",
  ].join("\n");

  for (const problem of contrastProblems(values, both)) problems.add(problem);
  const size = new TextEncoder().encode(html).length;
  if (size > GMAIL_CUTS_AT) {
    problems.add(
      `The mail weighs ${Math.ceil(size / 1024)} kB. Gmail cuts it off after ${GMAIL_CUTS_AT / 1024} kB.`,
    );
  }
  tell(problems);
  return { html, text: words.end(), problems: [...problems] };
}
