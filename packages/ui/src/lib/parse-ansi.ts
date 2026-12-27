import { convertColor, type RgbColor } from "./color-math.js";
import { safeUrl } from "./safe-url.js";

/**
 * Reads what a program writes for a terminal: colours, bold and the like, links, and lines that are written
 * over. Everything else that such a text can hold, such as a jump of the cursor, a new title for the window or
 * a sign that turns the order of the letters round, is left out and never shown.
 *
 * The text comes from a program, so nothing in it is trusted: what is given is text, a colour is a name or
 * six digits, and a link leads to http or https. The time it takes grows with the length and not faster. No
 * "use client": a server can read a log as well.
 */

const names = ["black", "red", "green", "yellow", "blue", "magenta", "cyan", "white"] as const;

export type AnsiColorName = (typeof names)[number] | `bright-${(typeof names)[number]}`;

/** One of the sixteen that every terminal has, or a colour of its own as six digits: "#ff8700". */
export type AnsiColor = AnsiColorName | `#${string}`;

export interface AnsiLook {
  color?: AnsiColor | undefined;
  background?: AnsiColor | undefined;
  bold?: true | undefined;
  dim?: true | undefined;
  italic?: true | undefined;
  underline?: true | undefined;
  strike?: true | undefined;
  /** The colours of the text and of what is behind it change places. */
  inverse?: true | undefined;
  /** Where the text leads: http or https, and nothing else. */
  href?: string | undefined;
}

/** A piece of a line that looks the same from its first letter to its last. */
export interface AnsiSpan extends AnsiLook {
  text: string;
}

/** Where the reading stopped. It is plain data. Hand it on as it is, since what is in it may change. */
export interface AnsiState {
  /** The line that isn't finished yet, sign by sign. */
  signs: readonly string[];
  looks: readonly AnsiLook[];
  /** Where the next sign goes. */
  column: number;
  look: AnsiLook;
  /** A code whose end is still to come. */
  rest: string;
}

export interface ParsedAnsi {
  /** The pieces of each line. An empty line has none. */
  lines: AnsiSpan[][];
  state: AnsiState;
}

const ESC = 0x1b;
/** No code is longer that means anything. */
const LONGEST = 4096;

/** What ends the text in a code: a bell, ESC, and what breaks it off. */
const stops = "\u0007\u0018\u001a\u001b\u009c\n\r";

/** The signs of old terminals that stand for ESC and the one after it: a bracket, or what opens a text. */
const isOldCode = (code: number) =>
  code === 0x90 || code === 0x98 || code === 0x9b || (code > 0x9c && code < 0xa0);

/** The end of a code that begins at `at`, and what it says. `null` while its end is missing. */
function readCode(text: string, at: number) {
  const code = text.charCodeAt(at);
  const opens = code === ESC ? at + 1 : at;
  const kind = code === ESC ? text.charAt(opens) : String.fromCharCode(code - 0x40);
  if (!kind) return null;
  let end = opens + 1;
  if (kind === "[") {
    while (end < text.length && /[ -?]/.test(text.charAt(end))) end++;
    if (end === text.length) return null;
    const last = text.charAt(end);
    const said = text.slice(opens + 1, end);
    // Anything else in it, such as a new line, ends it without a meaning.
    return /[@-~]/.test(last) ? { end: end + 1, kind: last, said } : { end, kind: "", said };
  }
  if (/[\]PX^_]/.test(kind)) {
    // Up to a bell, or to ESC and a backslash. A new line ends it too, or one that was cut off would take
    // the rest of the output with it.
    while (end < text.length && !stops.includes(text.charAt(end))) end++;
    const isEsc = text.charCodeAt(end) === ESC;
    if (end + (isEsc ? 1 : 0) >= text.length) return null;
    const said = text.slice(opens + 1, end);
    if (isEsc) return { end: text.charAt(end + 1) === "\\" ? end + 2 : end, kind, said };
    return { end: /[\n\r]/.test(text.charAt(end)) ? end : end + 1, kind, said };
  }
  while (/[ -/]/.test(text.charAt(end - 1))) end++;
  if (end > text.length) return null;
  return { end: /[0-~]/.test(text.charAt(end - 1)) ? end : end - 1, kind: "", said: "" };
}

const hex = (channels: readonly number[]): AnsiColor =>
  `#${channels.map((one) => one.toString(16).padStart(2, "0")).join("")}`;

/** One of the 256: the sixteen, a cube of six steps each way, and 24 greys. */
function numbered(index: number): AnsiColor | undefined {
  if (index < 16) return named(index % 8, index > 7);
  if (index > 231) return hex([8, 8, 8].map((one) => one + (index - 232) * 10));
  const step = (by: number) => {
    const at = Math.floor((index - 16) / by) % 6;
    return at && at * 40 + 55;
  };
  return hex([step(36), step(6), step(1)]);
}

const named = (index: number, isBright: boolean): AnsiColorName | undefined => {
  const name = names[index];
  return name && (isBright ? `bright-${name}` : name);
};

const isByte = (value: number | undefined): value is number =>
  value !== undefined && Number.isInteger(value) && value >= 0 && value < 256;

/** The colour that `5;208` or `2;255;135;0` means, and how many numbers that took. */
function ownColour(numbers: readonly number[]): { color: AnsiColor | undefined; took: number } {
  const [way, ...rest] = numbers;
  if (way === 5) return { color: isByte(rest[0]) ? numbered(rest[0]) : undefined, took: 2 };
  if (way !== 2) return { color: undefined, took: 1 };
  const channels = rest.slice(0, 3);
  const isWhole = channels.length === 3 && channels.every(isByte);
  return { color: isWhole ? hex(channels) : undefined, took: 4 };
}

const flags = {
  1: "bold",
  2: "dim",
  3: "italic",
  4: "underline",
  7: "inverse",
  9: "strike",
  21: "underline",
} as const;
const ends = {
  22: ["bold", "dim"],
  23: ["italic"],
  24: ["underline"],
  27: ["inverse"],
  29: ["strike"],
  39: ["color"],
  49: ["background"],
} as const;

/** The look after `1;31` and the like. What it doesn't know changes nothing. */
function restyled(look: AnsiLook, said: string): AnsiLook {
  // With one of these it is a setting of the terminal that only ends alike.
  if (/[^\d:;]/.test(said)) return look;
  let next: AnsiLook = { ...look };
  const parts = said.split(";");
  for (let at = 0; at < parts.length; at++) {
    const [code = 0, ...more] = (parts[at] ?? "").split(":", 8).map(Number);
    const isBack = code >= 40 && code < 50;
    if (code === 0) next = look.href === undefined ? {} : { href: look.href };
    else if (code === 38 || code === 48 || code === 58) {
      // `38;2;255;135;0`, or in one part with colons, where a place for the colour space may be left empty.
      const isOne = more.length > 0;
      const numbers = isOne
        ? more[0] === 2 && more.length > 4
          ? [2, ...more.slice(2)]
          : more
        : parts.slice(at + 1, at + 5).map(Number);
      const { color, took } = ownColour(numbers);
      if (!isOne) at += took;
      if (color && code !== 58) next[isBack ? "background" : "color"] = color;
    } else if (code === 4 && more[0] === 0) delete next.underline;
    else if (code in flags) next[flags[code as keyof typeof flags]] = true;
    else if (code in ends) for (const one of ends[code as keyof typeof ends]) delete next[one];
    else {
      const bright = code >= 90 && code < 108;
      const color = code >= 30 ? named(code % 10, bright) : undefined;
      if (color && (code < 50 || bright))
        next[isBack || code >= 100 ? "background" : "color"] = color;
    }
  }
  return next;
}

const sameLook = (a: AnsiLook, b: AnsiLook) =>
  a === b ||
  (a.color === b.color &&
    a.background === b.background &&
    a.bold === b.bold &&
    a.dim === b.dim &&
    a.italic === b.italic &&
    a.underline === b.underline &&
    a.strike === b.strike &&
    a.inverse === b.inverse &&
    a.href === b.href);

function spansOf(signs: readonly string[], looks: readonly AnsiLook[]): AnsiSpan[] {
  const spans: AnsiSpan[] = [];
  let from = 0;
  for (let at = 1; at <= signs.length; at++) {
    const look = looks[from] ?? {};
    if (at < signs.length && sameLook(look, looks[at] ?? {})) continue;
    spans.push({ ...look, text: signs.slice(from, at).join("") });
    from = at;
  }
  return spans;
}

/** Signs that turn the order of what follows, with which a line could show other words than it has. */
const isTurning = (code: number) =>
  (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069);

/**
 * Gives the lines of a program's output, each as pieces of text with their look.
 *
 * Output that arrives in parts is read part by part: hand on the `state` of the last one. The first line of
 * the answer is then the last one you have, with what has come to it, and takes its place. So a progress bar
 * that goes back to the start of its line 400 times is one line, and a code that is cut in two by the end of
 * a part is read as soon as the rest is there. A line that isn't finished is gone through again with each part,
 * so gather what comes sign by sign and hand it on a few times a second.
 */
export function parseAnsi(text: string, state?: AnsiState): ParsedAnsi {
  const all = (state?.rest ?? "") + text;
  const lines: AnsiSpan[][] = [];
  let signs = [...(state?.signs ?? [])];
  let looks = [...(state?.looks ?? [])];
  let column = state?.column ?? 0;
  let look = state?.look ?? {};
  let rest = "";

  for (let at = 0; at < all.length; ) {
    // The last one is read as half a sign at most: the engine of Node 24 (V8 13.6) may read past the end of a
    // text that was cut out of a longer one, and would find the other half there.
    const code = (at === all.length - 1 ? all.charCodeAt(at) : all.codePointAt(at)) ?? 0;
    if (code === ESC || isOldCode(code)) {
      const read = readCode(all, at);
      if (!read) {
        rest = all.slice(at);
        // The question mark makes it one that means nothing here, and its end is still waited for: a picture
        // that comes in many parts would otherwise be shown as letters.
        if (rest.length > LONGEST) rest = `${rest.slice(0, code === ESC ? 2 : 1)}?`;
        break;
      }
      at = read.end;
      const { kind, said } = read;
      if (kind === "m") look = restyled(look, said);
      else if (kind === "K") {
        // Clears the line from here on, or all of it, which "up to here" is at its end. Whoever clears all of
        // it goes back to its start.
        const isAll = said === "2" || (said === "1" && column >= signs.length);
        if (isAll) column = 0;
        if (isAll || said !== "1") signs.length = looks.length = Math.min(signs.length, column);
      } else if (kind === "G") column = Math.min(Math.max(Number(said) || 1, 1) - 1, signs.length);
      else if (kind === "]" && said.startsWith("8;")) {
        const address = said.slice(said.indexOf(";", 2) + 1);
        const safe =
          address.length > LONGEST
            ? null
            : safeUrl(address, { schemes: ["http", "https"], relative: false });
        look = { ...look };
        if (safe) look.href = safe.href;
        else delete look.href;
      }
      continue;
    }
    // Half a sign, whose other half comes with the next part.
    if (at === all.length - 1 && code >= 0xd800 && code < 0xdc00) {
      rest = all.slice(at);
      break;
    }
    at += code > 0xffff ? 2 : 1;
    if (code === 0x0a) {
      lines.push(spansOf(signs, looks));
      signs = [];
      looks = [];
      column = 0;
    } else if (code === 0x0d) column = 0;
    else if (code === 0x08) column = Math.max(0, column - 1);
    else if (code === 0x09 || (code > 0x1f && !(code > 0x7e && code < 0xa0) && !isTurning(code))) {
      signs[column] = String.fromCodePoint(code);
      looks[column++] = look;
    }
  }
  lines.push(spansOf(signs, looks));
  return { lines, state: { signs, looks, column, look, rest } };
}

/**
 * The colours of text and of what is behind it, each mixed with the theme's own: what a terminal calls red has
 * no 4.5:1 on white, and its yellow has none at all. So all of them can be read on the page, a card and a muted
 * surface, in light and in dark, and on a dark box with the class `dark` as well. Tailwind only writes the
 * classes that it finds spelled out.
 */
export const ansiClasses: Readonly<
  Record<AnsiColorName, { readonly text: string; readonly background: string }>
> = {
  black: { text: "text-foreground", background: "bg-muted" },
  red: {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.2_27)_65%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.2_27)_18%,--theme(--color-background))]",
  },
  green: {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.16_150)_65%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.16_150)_18%,--theme(--color-background))]",
  },
  yellow: {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.13_85)_65%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.13_85)_18%,--theme(--color-background))]",
  },
  blue: {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.19_262)_65%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.19_262)_18%,--theme(--color-background))]",
  },
  magenta: {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.2_330)_65%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.2_330)_18%,--theme(--color-background))]",
  },
  cyan: {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.11_205)_65%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.11_205)_18%,--theme(--color-background))]",
  },
  white: { text: "text-foreground", background: "bg-muted" },
  "bright-black": { text: "text-muted-foreground", background: "bg-muted" },
  "bright-red": {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.2_27)_70%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.2_27)_18%,--theme(--color-background))]",
  },
  "bright-green": {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.16_150)_70%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.16_150)_18%,--theme(--color-background))]",
  },
  "bright-yellow": {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.13_85)_70%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.13_85)_18%,--theme(--color-background))]",
  },
  "bright-blue": {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.19_262)_70%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.19_262)_18%,--theme(--color-background))]",
  },
  "bright-magenta": {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.2_330)_70%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.2_330)_18%,--theme(--color-background))]",
  },
  "bright-cyan": {
    text: "text-[color-mix(in_oklab,oklch(0.62_0.11_205)_70%,--theme(--color-foreground))]",
    background: "bg-[color-mix(in_oklab,oklch(0.62_0.11_205)_18%,--theme(--color-background))]",
  },
  "bright-white": { text: "text-foreground", background: "bg-muted" },
};

export interface AnsiStyle {
  className: string;
  style?: Readonly<Record<string, string>> | undefined;
}

/**
 * The classes and the style that draw a piece. A colour of six digits keeps its hue and its strength, and gets
 * a lightness that can be read. Dim text is only drawn dim where it has no colour, since a colour made weaker
 * could no longer be read. No level or state is said by a colour alone: say it in words as well.
 */
export function ansiStyle(look: AnsiLook): AnsiStyle {
  const { bold, dim, italic, underline, strike, inverse } = look;
  const [front, back] = inverse ? [look.background, look.color] : [look.color, look.background];
  const style: Record<string, string> = {};
  const own = (color: `#${string}`, part: "text" | "background") => {
    const [r, g, b] = [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16) || 0);
    const { c, h } = convertColor({ space: "rgb", r, g, b, alpha: 1 } as RgbColor, "oklch");
    style[`--glowyx-parse-ansi-${part}`] = `oklch(0.62 ${c.toFixed(3)} ${h.toFixed(1)})`;
    return part === "text"
      ? "text-[color-mix(in_oklab,var(--glowyx-parse-ansi-text)_65%,--theme(--color-foreground))]"
      : "bg-[color-mix(in_oklab,var(--glowyx-parse-ansi-background)_18%,--theme(--color-background))]";
  };
  const isNamed = (color: AnsiColor): color is AnsiColorName => Object.hasOwn(ansiClasses, color);
  const className = [
    front
      ? isNamed(front)
        ? ansiClasses[front].text
        : own(front as `#${string}`, "text")
      : inverse && !back
        ? "text-background"
        : dim && !back && "text-muted-foreground",
    back
      ? isNamed(back)
        ? ansiClasses[back].background
        : own(back as `#${string}`, "background")
      : inverse && !front && "bg-foreground",
    (back || inverse) && "[print-color-adjust:exact]",
    bold && "font-semibold",
    italic && "italic",
    underline && strike
      ? "[text-decoration-line:underline_line-through]"
      : underline
        ? "underline"
        : strike && "line-through",
  ]
    .filter(Boolean)
    .join(" ");
  return Object.keys(style).length > 0 ? { className, style } : { className };
}
