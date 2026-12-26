/**
 * Writes a mail out of React elements: a whole HTML document that mail programs understand, and the
 * same mail as text. For a server, a script or a test.
 */
import type { ReactElement } from "react";
import { contrastRatio, convertColor, formatColor, parseColor } from "./color-math.js";

export interface RenderedEmail {
  /** The whole document, from its doctype to the end. */
  html: string;
  /** The same mail as plain text, for programs that show no HTML. Send both. */
  text: string;
  /** What would go wrong, a sentence for each: an address without its site, a colour that is hard to read. */
  problems: string[];
}

/** By their names in small letters, each value as it stands in the markup. */
type Attributes = Map<string, string>;
type Direction = "ltr" | "rtl";

/** Gmail shows no more of a mail than this and ends it with a link to the rest. */
const GMAIL_CUTS_AT = 102 * 1024;

/** An element that isn't closed yet. */
interface Open {
  tag: string;
  /** What comes after its end. */
  after: string;
  dir: Direction;
  /** Its `text-align`, which it hands on. */
  align: string;
  /** The text version has nothing of what is in it. */
  silent: boolean;
  /** Whether the table around it only places things. */
  layout: boolean;
  done?: (() => void) | undefined;
}

/**
 * What a mail is made of: a comment, a script or a style with all that is in it, a tag, words, and a
 * sign that opens nothing. React writes only the plainest of it, but `dangerouslySetInnerHTML` may bring
 * all that HTML allows.
 */
const pieces =
  /<!--[\s\S]*?-->|<!(?!--)[^>]*>|<(script|style)(?=[\s>])[\s\S]*?<\/\1\s*>|<(\/?)([a-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>|[^<]+|</gi;
const attribute = /([^\s=/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
const empty = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/;

const signs = new Map(
  "amp & lt < gt > quot \" apos ' nbsp \u00a0 copy © reg ® trade ™ euro € pound £ hellip … ndash – mdash — lsquo ‘ rsquo ’ sbquo ‚ ldquo “ rdquo ” bdquo „ laquo « raquo » bull • middot · times × deg ° szlig ß"
    .split(" ")
    .reduce<[string, string][]>((all, word, at, words) => {
      if (at % 2) all.push([words[at - 1] ?? "", word]);
      return all;
    }, []),
);
/** Many editors write "&eacute;" for é: a letter and its accent. */
const accents: Record<string, string> = {
  grave: "\u0300",
  acute: "\u0301",
  circ: "\u0302",
  tilde: "\u0303",
  uml: "\u0308",
  ring: "\u030a",
  cedil: "\u0327",
};
const decode = (text: string) =>
  text.replace(
    /&(?:#x([\da-f]+)|#(\d+)|([a-z])(grave|acute|circ|tilde|uml|ring|cedil)|(\w+));/gi,
    (whole, hex, number, letter, accent, name) => {
      if (letter) return (letter + accents[accent.toLowerCase()]).normalize();
      if (name) return signs.get(name) ?? whole;
      const code = hex ? Number.parseInt(hex, 16) : Number(number);
      return code > 0x10ffff ? "\ufffd" : String.fromCodePoint(code);
    },
  );
const quote = (text: string) =>
  text.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const encode = (text: string) => quote(text.replace(/&/g, "&amp;"));

const write = (attributes: Attributes) =>
  [...attributes].map(([name, value]) => ` ${name}="${quote(value)}"`).join("");

/** The declarations of a style. A semicolon between quotation marks or brackets ends none. */
function declarationsOf(style: string): string[] {
  const found: string[] = [];
  let from = 0;
  let depth = 0;
  let mark = "";
  for (let at = 0; at < style.length; at++) {
    const sign = style.charAt(at);
    if (sign === "\\") at++;
    else if (mark) mark = sign === mark ? "" : mark;
    else if (sign === '"' || sign === "'") mark = sign;
    else if (sign === "(") depth++;
    else if (sign === ")") depth = Math.max(0, depth - 1);
    else if (sign === ";" && !depth) {
      found.push(style.slice(from, at).trim());
      from = at + 1;
    }
  }
  // What is still open ends with the style, as in a browser. In the rule for the dark it would go on.
  found.push(style.slice(from).trim() + mark + ")".repeat(depth));
  return found.filter(Boolean);
}

/** What the frame says about each variable, by day and by night. */
function valuesOf(style: string): Map<string, readonly [light: string, dark: string]> {
  const values = new Map<string, readonly [string, string]>();
  for (const text of declarationsOf(style)) {
    const [, name, value] = /^(--glowyx-email-[\w-]+):([\s\S]*)$/.exec(text) ?? [];
    if (!name || value === undefined) continue;
    const both = /^var\(--glowyx-if-light, (.*)\) var\(--glowyx-if-dark, (.*)\)$/.exec(value);
    values.set(name, both ? [both[1] ?? "", both[2] ?? ""] : [value, value]);
  }
  return values;
}

const sideOf = (at: string, dir: Direction) =>
  (at === "start") === (dir === "ltr") ? "left" : "right";

/** Many programs know left and right only. */
function withSides(text: string, dir: Direction): string {
  const side = (way: string, at: string) =>
    way === "inline" ? sideOf(at, dir) : at === "start" ? "top" : "bottom";
  return text
    .replace(
      /^(margin|padding|border)-(inline|block)-(start|end)/,
      (_, what, way, at) => `${what}-${side(way, at)}`,
    )
    .replace(
      /^(margin|padding)-(inline|block):\s*([^\s()]+)(?:\s+([^\s()]+))?$/,
      (_, what, way, start, end = start) =>
        `${what}-${side(way, "start")}:${start};${what}-${side(way, "end")}:${end}`,
    )
    .replace(/^text-align:\s*(start|end)\b/, (_, at) => `text-align:${sideOf(at, dir)}`);
}

/** A colour as old programs read it. Gmail drops the whole style of an element that has a newer form. */
function plainColor(written: string): string {
  const color = parseColor(written);
  if (!color) return written;
  if (color.alpha === 1) return formatColor(color);
  const { r, g, b } = convertColor(color, "rgb");
  return `rgba(${[r, g, b].map(Math.round).join(",")},${Number(color.alpha.toFixed(3))})`;
}

/** Which of the open elements a tag closes. As in a browser, none of those around its cell or its table. */
function openAt(stack: readonly Open[], tag: string): number {
  const walls = /^(table|tbody|thead|tfoot|tr|td|th|caption)$/.test(tag)
    ? /^table$/
    : /^(table|td|th|caption)$/;
  for (let at = stack.length - 1; at >= 0; at--) {
    const { tag: open } = stack[at] as Open;
    if (open === tag) return at;
    if (walls.test(open)) break;
  }
  return -1;
}

/**
 * Tables for Outlook on Windows, which knows no max-width and puts no boxes beside each other. A row stands
 * where the text around it does, and runs its way: it begins before the element that says it. A cell in it
 * stands on the height that its style says.
 */
function forOutlook(
  what: string,
  align: string,
  dir: Direction,
  style: string,
): readonly [before: string, after: string] {
  // It shows a picture that has display:none.
  if (what === "none") return ["<!--[if !mso]><!-->", "<!--<![endif]-->"];
  const [, kind, width] = /^(box|row|cell)(?::(\d+))?$/.exec(what) ?? [];
  if (!kind) return ["", ""];
  const wide = width ? ` width="${width}"` : "";
  const middle = kind === "box" || align === "center" ? ' align="center"' : "";
  const way = kind === "row" ? ` dir="${dir}"` : "";
  const table = `<table role="presentation"${way}${middle}${wide} cellpadding="0" cellspacing="0" border="0"><tr>`;
  const height = /vertical-align:\s*middle/.test(style) ? "middle" : "top";
  const [open, close] = {
    box: [`${table}<td>`, "</td></tr></table>"],
    row: [table, "</tr></table>"],
    cell: [`<td valign="${height}"${wide}>`, "</td>"],
  }[kind as "box" | "row" | "cell"] as [string, string];
  return [`<!--[if mso]>${open}<![endif]-->`, `<!--[if mso]>${close}<![endif]-->`];
}

const listTag = /^[ou]l$/;
const wideTag = /^(p|h[1-6]|blockquote|pre|dl|figure)$/;
const blockTag =
  /^(div|table|caption|tr|li|hr|d[dt]|figcaption|address|section|article|aside|header|footer|main|nav|form|center)$/;

/**
 * Writes the text version while the mail goes by. What stands between two words is kept until the second
 * comes, so nothing is ever read again: the time grows with the length and no faster.
 */
function textWriter() {
  const said: (readonly [before: string, words: string])[] = [];
  /** The number of the next point of each list around, and none for a list without numbers. */
  const lists: (number | undefined)[] = [];
  /**
   * What comes before the next word: line breaks, or else a space, and then the sign of a point or the
   * room between two cells.
   */
  let lines = 0;
  let room = "";
  let point = "";
  let afterPicture = false;
  /** Where the row of a table begins. */
  let row = 0;

  const put = (words: string) => {
    said.push([(said.length ? "\n".repeat(lines) || room : "") + point, words]);
    lines = 0;
    room = "";
    point = "";
  };
  /** Ends the line, and leaves `least - 1` empty ones. */
  const gap = (least: number) => {
    room = "";
    // What is in a point or in a cell begins on its line.
    if (!point) lines = Math.max(lines, least);
  };
  const add = (words: string) => {
    const line = words.replace(/[\u00ad\u200b\u2060\ufeff]/g, "").replace(/[ \t\r\n]+/g, " ");
    if (!line) return;
    const inner = line.trim();
    if (!inner) {
      room ||= " ";
      return;
    }
    room ||= line.slice(0, line.length - line.trimStart().length);
    if (afterPicture && /^[\p{L}\p{N}]/u.test(inner)) room ||= " ";
    afterPicture = false;
    put(inner);
    room = line.slice(line.trimEnd().length);
  };
  const space = (tag: string) => {
    const lone = wideTag.test(tag) || (listTag.test(tag) && lists.length < 2);
    if (lone) gap(2);
    else if (blockTag.test(tag) || listTag.test(tag)) gap(1);
  };
  return {
    add,
    gap,
    open(tag: string, start?: string) {
      if (listTag.test(tag))
        lists.push(tag === "ol" ? Number.parseInt(start ?? "1", 10) || 0 : undefined);
      space(tag);
      if (tag === "br") {
        room = "";
        if (!point) lines = Math.min(lines + 1, 2);
      } else if (tag === "hr") {
        put("----------");
        gap(1);
      } else if (tag === "tr") {
        row = said.length;
      } else if (tag === "li") {
        const at = Math.max(0, lists.length - 1);
        const number = lists[at];
        point = `${"  ".repeat(at)}${number === undefined ? "-" : `${number}.`} `;
        if (number !== undefined) lists[at] = number + 1;
      }
    },
    close(tag: string) {
      // A point or a cell with nothing in it.
      if (tag === "li" || tag === "tr" || listTag.test(tag)) point = "";
      space(tag);
      if (listTag.test(tag)) lists.pop();
    },
    /** Its words stand for a picture, and a word right beside it isn't one with them. */
    picture(alt: string) {
      if (!alt.trim()) return;
      room ||= " ";
      add(alt);
      afterPicture = true;
    },
    /** Between two cells of a row, whatever stands in them. */
    apart() {
      if (said.length === row) return;
      lines = 0;
      point = "  ";
    },
    at: () => said.length,
    /** Puts the address behind the words of a link, unless they are the address. */
    link(from: number, href: string) {
      // A browser leaves line breaks out of an address, and here they would write lines of their own.
      const address = href
        .replace(/[\t\r\n]+/g, "")
        .trim()
        .replace(/^mailto:([^?]*)[\s\S]*$/i, "$1")
        .replace(/^tel:/i, "");
      const words = said
        .slice(from)
        .map(([before, word], at) => (at ? before + word : word))
        .join("");
      const bare = (place: string) => place.replace(/^https?:\/\//i, "").replace(/\/$/, "");
      if (!words) put(address);
      else if (bare(words) !== bare(address)) said.push(["", ` (${address})`]);
    },
    end: () => {
      const text = said.map(([before, words]) => before + words).join("");
      return text && `${text.replace(/\u00a0/g, " ")}\n`;
    },
  };
}

/** The attributes that take an address, and whether it is that of a picture. */
const addresses = new Map([
  ["href", false],
  ["xlink:href", false],
  ["action", false],
  ["formaction", false],
  ["data", false],
  ["src", true],
  ["srcset", true],
  ["poster", true],
  ["background", true],
]);

const short = (text: string) => (text.length > 90 ? `${text.slice(0, 90)}…` : text);

/** What is wrong with an address, for a mail that is read far from your site, and whether it stays out. */
function addressProblem(address: string, picture: boolean): [problem?: string, out?: boolean] {
  // Browsers skip spaces and control characters in front of it, and line breaks within.
  const place = Array.from(address)
    .filter((sign) => sign > " ")
    .join("");
  const name = `"${short(address.trim())}"`;
  if (/^javascript:/i.test(place)) return [`${name} runs a script. It was left out.`, true];
  if (picture && /^data:image\//i.test(place)) {
    return [
      "A picture is written into the mail (data:), which Gmail doesn't show. Put it on your site and give its address.",
    ];
  }
  if (/^data:/i.test(place))
    return [`${name} is a file written out (data:) and no address. It was left out.`, true];
  return /^[a-z][a-z\d+.-]*:/i.test(place)
    ? []
    : [`${name} leads nowhere in a mail. Write the whole address, with https:// and your site.`];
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

const NO_SCRIPT = "A script runs in no mail program. It was left out.";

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
  /** The class for each set of declarations that are others in the dark. */
  const dark = new Map<string, string>();
  const stack: Open[] = [];
  let values: ReturnType<typeof valuesOf> | undefined;
  let frame = { lang: "en", dir: "ltr" as Direction, title: "", mode: "", ground: "" };
  let body = "";
  let styles = "";

  /** Whether an address goes into the mail. */
  const goes = (address: string, picture: boolean) => {
    const [problem, out] = addressProblem(address, picture);
    if (problem) problems.add(problem);
    return !out;
  };

  /** Pictures and colours of one declaration as they are sent. */
  const plainValue = (text: string) =>
    text.replace(
      /url\(((?:"[^"]*"|'[^']*'|[^()"'])*)\)|#(?:[\da-f]{4}){1,2}\b|\b(?:rgb|hsl|oklch)a?\([^()]*\)/gi,
      (written, address?: string) =>
        address === undefined
          ? plainColor(written)
          : goes(address.trim().replace(/^(["'])([\s\S]*)\1$/, "$2"), true)
            ? written
            : "none",
    );

  /** One style as it is sent, and the class for its night. */
  const plain = (style: string, dir: Direction) => {
    const day: string[] = [];
    const night: string[] = [];
    const others: string[] = [];
    for (const text of declarationsOf(style)) {
      if (text.startsWith("--glowyx-")) continue;
      const [light, dusk] = ([0, 1] as const).map((mode) =>
        withSides(
          plainValue(
            text.replace(
              /var\((--glowyx-email-[\w-]+)\)/g,
              (_, name) => values?.get(name)?.[mode] ?? "inherit",
            ),
          ),
          dir,
        ),
      ) as [string, string];
      if (/\b(?:var|color-mix|light-dark|(?:ok)?lab|lch|hwb|color)\(/i.test(light)) {
        problems.add(
          `"${short(light)}" has a value that Gmail and Outlook don't know. Write it out, such as "#2351de".`,
        );
      }
      day.push(light);
      if (light === "display:none") day.push("mso-hide:all");
      // What comes later takes a part of it back, as "border-top" does of "border": then also at night.
      const [property = ""] = light.split(":");
      const again = others.some(
        (other) => property.startsWith(`${other}-`) || other.startsWith(`${property}-`),
      );
      // A sign that would end the rule or the whole stylesheet.
      if ((light === dusk && !again) || /[<>{}\r\n]|\/\*/.test(dusk)) continue;
      others.push(property);
      night.push(...dusk.split(/;(?=(?:margin|padding)-)/));
    }
    const rule = night
      .map((line) => `${line.replace(/!important$/i, "").trimEnd()} !important`)
      .join(";");
    if (rule && !dark.has(rule)) dark.set(rule, `dark-${dark.size + 1}`);
    return { style: day.join(";"), name: dark.get(rule) };
  };

  for (const [piece, whole, closes, name, rest = ""] of markup.matchAll(pieces)) {
    const around = stack.at(-1);
    if (whole) {
      if (!around) continue;
      // Gmail reads a stylesheet in the head only.
      if (whole.toLowerCase() === "style") styles += piece;
      else problems.add(NO_SCRIPT);
      continue;
    }
    if (name === undefined) {
      if (!around) continue;
      body += piece === "<" ? "&lt;" : piece;
      if (!piece.startsWith("<!") && !around.silent) words.add(decode(piece));
      continue;
    }
    const tag = name.toLowerCase();
    if (closes) {
      const at = openAt(stack, tag);
      // It closes nothing that is open.
      if (at < 0) continue;
      // HTML needs no end for some, such as a paragraph before the next one.
      for (const ended of stack.splice(at).reverse()) {
        ended.done?.();
        if (!ended.silent) words.close(ended.tag);
        body += (ended.tag === tag ? `</${tag}>` : "") + ended.after;
      }
      // What follows the frame isn't part of the mail.
      if (!stack.length) break;
      continue;
    }

    const attributes: Attributes = new Map();
    for (const [, key = "", ...found] of rest.matchAll(attribute)) {
      const small = key.toLowerCase();
      if (!attributes.has(small)) attributes.set(small, found.find((value) => value) ?? "");
    }
    const read = (key: string) => {
      const value = attributes.get(key);
      return value === undefined ? undefined : decode(value);
    };
    const take = (key: string) => {
      const value = read(key);
      attributes.delete(key);
      return value;
    };
    if (!around) {
      // React 19 writes hints for pictures in front of all.
      if (!attributes.has("data-email-frame")) continue;
      values = valuesOf(read("style") ?? "");
      frame = {
        lang: read("lang") ?? "en",
        dir: read("dir") === "rtl" ? "rtl" : "ltr",
        title: take("data-email-title") ?? "",
        mode: take("data-email-frame") ?? "",
        ground: "",
      };
    }
    if (tag === "script") {
      problems.add(NO_SCRIPT);
      continue;
    }
    const written = read("dir")?.toLowerCase();
    const dir = written === "ltr" || written === "rtl" ? written : (around?.dir ?? "ltr");
    const own = take("data-email-text");
    const said = take("data-email-problem");
    for (const problem of said ? said.split("\n") : []) problems.add(problem);
    const outlook = take("data-email-outlook") ?? "";
    for (const key of [...attributes.keys()]) {
      if (key.startsWith("on")) problems.add(NO_SCRIPT);
      if (/^(data-|on)/.test(key)) attributes.delete(key);
    }

    for (const [key, picture] of addresses) {
      const value = read(key);
      if (value === undefined) continue;
      const all =
        key === "srcset"
          ? [...value.matchAll(/(?:^|,)\s*([^\s,]\S*)/g)].map(([, address = ""]) => address)
          : [value];
      // What was looked at is what is written.
      if (all.map((address) => goes(address, picture)).every(Boolean)) {
        attributes.set(key, value.replace(/&/g, "&amp;"));
      } else attributes.delete(key);
    }
    if (tag === "img" && !attributes.has("alt")) {
      problems.add(
        `The picture "${short(read("src") ?? "")}" has no alt. Say what it shows, or alt="" for decoration.`,
      );
    }

    let style = read("style");
    let align =
      /(?:^|;)\s*text-align:\s*([\w-]+)/.exec(style ?? "")?.[1] ?? attributes.get("align");
    if (align === undefined) {
      align = around?.align ?? "start";
      // "start" is handed on as a side by now, and that is another one here.
      if (around && around.dir !== dir && /^(start|end)$/.test(align)) {
        style = `text-align:${align};${style ?? ""}`;
      }
    }
    const [before, after] = forOutlook(outlook, align, dir, style ?? "");
    if (style !== undefined) {
      const { style: sent, name: night } = plain(style, dir);
      attributes.set("style", sent.replace(/&/g, "&amp;"));
      if (night) attributes.set("class", `${attributes.get("class") ?? ""} ${night}`.trim());
      if (!around) {
        // Of all that the frame has, only its ground is that of the whole page.
        const ground = declarationsOf(style).filter((line) => line.startsWith("background"));
        const page = plain(ground.join(";"), dir);
        frame.ground = `${page.name ? ` class="${page.name}"` : ""} style="margin:0;padding:0;${encode(page.style)}"`;
      }
    }

    const silent =
      around?.silent === true || own !== undefined || tag === "title" || tag === "template";
    if (own && !around?.silent) {
      words.open(tag);
      words.add(own);
      words.gap(1);
    } else if (!silent) {
      if (tag === "td" || tag === "th") {
        if (around?.layout) words.gap(1);
        else words.apart();
      }
      words.open(tag, read("start"));
      if (tag === "img") words.picture(read("alt") ?? "");
    }
    // Inside a drawing an element may end with its own tag.
    const shut = /(^|[\s"'])\/$/.test(rest) ? "/" : "";
    body += `${before}<${tag}${write(attributes)}${shut}>`;
    if (empty.test(tag)) {
      body += after;
      continue;
    }
    const from = words.at();
    const href = read("href");
    stack.push({
      tag,
      after,
      dir,
      align,
      silent,
      layout: tag === "table" ? read("role") === "presentation" : (around?.layout ?? false),
      ...(tag === "a" && href && !silent ? { done: () => words.link(from, href) } : {}),
    });
  }

  if (!values) throw new Error("renderEmail needs an EmailFrame around the mail.");

  const both = frame.mode === "both";
  const scheme = both ? "light dark" : frame.mode;
  const night = [...dark].map(([rule, name]) => `.${name}{${rule}}`).join("");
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
    `<style>:root{color-scheme:${scheme}}${night && `@media (prefers-color-scheme:dark){${night}}`}</style>${styles}`,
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
