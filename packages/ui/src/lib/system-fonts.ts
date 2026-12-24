import type { FontEntry } from "./font-list.js";

/**
 * Font stacks from what devices have already, for pages that load no font. The same values are classes in
 * styles/system-fonts.css: change them there too.
 */

/** What a stack looks like, by its shape and not by the name of a face, since each device has its own. */
export type SystemFontName =
  | "interface"
  | "neutral"
  | "humanist"
  | "geometric"
  | "rounded"
  | "narrow"
  | "bookish"
  | "old-style"
  | "sturdy"
  | "high-contrast"
  | "slab"
  | "code"
  | "typewriter";

type System = "windows" | "macos" | "ios" | "android" | "linux";

/** A stack in the form of a font in Font List, so that a font picker takes both. */
export interface SystemFont extends FontEntry {
  source: "system";
  class: "sans" | "serif" | "slab" | "mono";
  suits: string;
  /** The value for `font-family`. */
  stack: string;
  /** The face that people see on each system as it comes, without office software. */
  faces: Readonly<Record<System, string>>;
  /** The systems that have no face of this kind. Theirs in `faces` is the plain one of the browser. */
  plainOn: readonly System[];
}

const latin = ["Latin"];
const european = ["Latin", "Cyrillic", "Greek"];

/** Every font of these systems has a regular and a bold. A weight between them falls to the nearest. */
const font = (
  id: SystemFontName,
  family: string,
  own: Pick<SystemFont, "class" | "suits" | "stack" | "faces" | "scripts"> &
    Partial<Pick<SystemFont, "italic" | "plainOn" | "weights">>,
): SystemFont => ({
  id: `system-${id}`,
  family,
  variable: false,
  weights: [400, 700],
  italic: true,
  source: "system",
  plainOn: [],
  ...own,
});

/**
 * Thirteen stacks, by name. The faces of each are near one another in width and height, and the last word
 * is always a generic family. A font that comes with office software only is left out where the system has
 * one of its own, so that a page looks the same on two computers of a kind; Rockwell alone is on Macs
 * anyway, and so Windows shows it too where Office brought it.
 */
export const systemFonts: Readonly<Record<SystemFontName, SystemFont>> = {
  interface: font("interface", "System Interface", {
    class: "sans",
    scripts: european,
    weights: [300, 400, 600, 700],
    suits: "tools, forms and anything that should look at home on the device",
    stack: 'system-ui, "Segoe UI", Roboto, "Noto Sans", Ubuntu, sans-serif',
    faces: {
      windows: "Segoe UI",
      macos: "San Francisco",
      ios: "San Francisco",
      android: "Roboto",
      linux: "the desktop's own font",
    },
  }),
  neutral: font("neutral", "System Neutral", {
    class: "sans",
    scripts: european,
    suits: "documents, tables and mails",
    stack: '"Helvetica Neue", Helvetica, Arial, "Liberation Sans", Roboto, sans-serif',
    faces: {
      windows: "Arial",
      macos: "Helvetica Neue",
      ios: "Helvetica Neue",
      android: "Roboto",
      linux: "Liberation Sans",
    },
  }),
  humanist: font("humanist", "System Humanist", {
    class: "sans",
    scripts: latin,
    suits: "friendly pages with little text",
    stack: '"Gill Sans", Candara, "Noto Sans", "DejaVu Sans", sans-serif',
    faces: {
      windows: "Candara",
      macos: "Gill Sans",
      ios: "Gill Sans",
      android: "Roboto",
      linux: "Noto Sans",
    },
    plainOn: ["android"],
  }),
  geometric: font("geometric", "System Geometric", {
    class: "sans",
    scripts: latin,
    suits: "titles, labels and product pages",
    stack: '"Avenir Next", Avenir, Corbel, "URW Gothic", sans-serif',
    faces: {
      windows: "Corbel",
      macos: "Avenir Next",
      ios: "Avenir Next",
      android: "Roboto",
      linux: "URW Gothic",
    },
    plainOn: ["android"],
  }),
  rounded: font("rounded", "System Rounded", {
    class: "sans",
    scripts: latin,
    italic: false,
    suits: "titles and figures of playful apps, above all on Apple's devices",
    stack: 'ui-rounded, "Hiragino Maru Gothic ProN", Quicksand, Nunito, sans-serif',
    faces: {
      windows: "Arial",
      macos: "San Francisco Rounded in Safari, elsewhere Hiragino Maru Gothic",
      ios: "San Francisco Rounded",
      android: "Roboto",
      linux: "the desktop's sans-serif",
    },
    plainOn: ["windows", "android", "linux"],
  }),
  narrow: font("narrow", "System Narrow", {
    class: "sans",
    scripts: latin,
    suits: "tables with many columns, labels and captions",
    stack:
      '"Avenir Next Condensed", "Bahnschrift SemiCondensed", "Arial Narrow", "Roboto Condensed", sans-serif-condensed, "Liberation Sans Narrow", sans-serif',
    faces: {
      windows: "Bahnschrift",
      macos: "Avenir Next Condensed",
      ios: "Avenir Next Condensed",
      android: "Roboto Condensed",
      linux: "Liberation Sans Narrow",
    },
  }),
  bookish: font("bookish", "System Bookish", {
    class: "serif",
    scripts: latin,
    suits: "long articles and documentation",
    stack: 'Charter, Cambria, "Noto Serif", serif',
    faces: {
      windows: "Cambria",
      macos: "Charter",
      ios: "Charter",
      android: "Noto Serif",
      linux: "Noto Serif",
    },
  }),
  "old-style": font("old-style", "System Old Style", {
    class: "serif",
    scripts: latin,
    suits: "stories, essays and invitations",
    stack: '"Iowan Old Style", "Palatino Linotype", Palatino, P052, serif',
    faces: {
      windows: "Palatino Linotype",
      macos: "Iowan Old Style",
      ios: "Iowan Old Style",
      android: "Noto Serif",
      linux: "P052",
    },
    plainOn: ["android"],
  }),
  sturdy: font("sturdy", "System Sturdy", {
    class: "serif",
    scripts: european,
    suits: "news, reports and text at small sizes",
    stack: 'Georgia, Gelasio, "Noto Serif", "DejaVu Serif", serif',
    faces: {
      windows: "Georgia",
      macos: "Georgia",
      ios: "Georgia",
      android: "Noto Serif",
      linux: "Noto Serif",
    },
  }),
  "high-contrast": font("high-contrast", "System High Contrast", {
    class: "serif",
    scripts: latin,
    suits: "large titles only: its hairlines vanish in small text",
    stack: 'Didot, "Bodoni 72", Constantia, "Noto Serif Display", serif',
    faces: {
      windows: "Constantia",
      macos: "Didot",
      ios: "Didot",
      android: "Noto Serif",
      linux: "the desktop's serif",
    },
    plainOn: ["android", "linux"],
  }),
  slab: font("slab", "System Slab", {
    class: "slab",
    scripts: latin,
    suits: "titles, posters and signs",
    stack: 'Rockwell, "Rockwell Nova", "Roboto Slab", "Sitka Text", "DejaVu Serif", serif',
    faces: {
      windows: "Sitka Text",
      macos: "Rockwell",
      ios: "Rockwell",
      android: "Noto Serif",
      linux: "DejaVu Serif",
    },
    plainOn: ["android"],
  }),
  code: font("code", "System Code", {
    class: "mono",
    scripts: european,
    suits: "code, logs and figures in columns",
    stack:
      'ui-monospace, "Cascadia Code", Menlo, Consolas, "Roboto Mono", "DejaVu Sans Mono", "Liberation Mono", monospace',
    faces: {
      windows: "Cascadia Code, on Windows 10 Consolas",
      macos: "SF Mono in Safari, elsewhere Menlo",
      ios: "SF Mono",
      android: "Droid Sans Mono",
      linux: "DejaVu Sans Mono",
    },
    plainOn: ["android"],
  }),
  typewriter: font("typewriter", "System Typewriter", {
    class: "mono",
    scripts: european,
    suits: "letters, scripts and forms that look typed",
    stack: '"Courier New", Courier, "Nimbus Mono PS", "Cutive Mono", monospace',
    faces: {
      windows: "Courier New",
      macos: "Courier New",
      ios: "Courier New",
      android: "Cutive Mono",
      linux: "Nimbus Mono PS",
    },
  }),
};

/**
 * On Windows `system-ui` is the font of the computer's language, not of the text, so Chinese, Japanese and
 * Korean on a computer in another language would come in whatever is left. Here their own fonts stand first.
 */
const interfaceIn: Readonly<Record<"ja" | "ko" | "zh" | "zh-Hant", string>> = {
  ja: '"Hiragino Sans", "Yu Gothic UI", Meiryo, "Noto Sans JP", "Noto Sans CJK JP"',
  ko: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR"',
  zh: '"PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC"',
  "zh-Hant":
    '"PingFang TC", "Microsoft JhengHei UI", "Microsoft JhengHei", "Noto Sans TC", "Noto Sans CJK TC"',
};

function eastAsian(lang: string): string | undefined {
  const [language = "", ...rest] = lang.toLowerCase().split(/[-_]/);
  if (language === "ja" || language === "ko") return interfaceIn[language];
  if (language === "yue") return interfaceIn["zh-Hant"];
  if (language !== "zh") return undefined;
  const traditional =
    rest.includes("hant") ||
    (!rest.includes("hans") && rest.some((part) => ["tw", "hk", "mo"].includes(part)));
  return interfaceIn[traditional ? "zh-Hant" : "zh"];
}

/**
 * The value for `font-family`, for places without a stylesheet of ours: a mail, a canvas, a chart. Pass the
 * text's language with `"interface"`: Chinese, Japanese and Korean have a list of their own there.
 *
 * ```tsx
 * <td style={{ fontFamily: systemFontStack("neutral") }}>
 * ```
 */
export function systemFontStack(name: SystemFontName, lang?: string): string {
  const { stack } = Object.hasOwn(systemFonts, name) ? systemFonts[name] : systemFonts.interface;
  const own = name === "interface" && lang ? eastAsian(lang) : undefined;
  return own ? `${own}, ${stack}` : stack;
}
