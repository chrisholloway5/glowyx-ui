/**
 * Stand-ins for web fonts: a font that the device has, stretched to the size of the coming one, so that
 * lines break where they will break and nothing jumps when it arrives. next/font does this by itself; this
 * is for everybody else.
 */

/** A font that comes with some systems, and whose letters were measured. */
export type LocalFont =
  | "Arial"
  | "Helvetica Neue"
  | "Roboto"
  | "Georgia"
  | "Times New Roman"
  | "Noto Serif"
  | "Consolas"
  | "Courier New"
  | "Menlo"
  | "Roboto Mono";

/** The numbers of a font, as its file has them. */
export interface FontMetrics {
  /** The font's name in your CSS. */
  family: string;
  /** What its letters look like, which decides what stands in for it. */
  class: "sans" | "serif" | "mono";
  /** From the file's table `hhea`, in its own units. */
  ascent: number;
  /** Also from `hhea`. Fonts have it as a negative number, and a positive one means the same. */
  descent: number;
  lineGap: number;
  unitsPerEm: number;
  /**
   * How wide its letters are on average, each counted as often as people write it in Latin text:
   * `xWidthAvg` of the package `@capsizecss/unpack`. Without it only the height is matched, as for scripts
   * whose local fonts differ from system to system.
   */
  averageWidth?: number | undefined;
  /** The same for its bold. Leave it out for a font without one. */
  boldWidth?: number | undefined;
  /**
   * The same for other weights whose letters are much wider or narrower than those, by the weight:
   * `{ 600: 508, 800: 789 }`. A weight that isn't here is as wide as the next one towards 400 or 700.
   */
  widths?: Readonly<Record<number, number>> | undefined;
  /** `false` when no font on the common systems can stand in for it. */
  standIn?: false | undefined;
}

export interface FontFallbackOptions {
  /** The local fonts to try, the best first. By default three of its class. */
  from?: readonly LocalFont[] | undefined;
  /** The font's name in your CSS, when it isn't the one of the metrics. */
  family?: string | undefined;
}

export interface FontFallback {
  /** The `@font-face` rules of the stand-in: put them in a stylesheet. Empty when there is none. */
  css: string;
  /** The value for `font-family`: the font, its stand-in, and the system's own. */
  fontFamily: string;
}

interface LocalFace {
  /** Its names in `local()`: browsers go by the full name or the PostScript name. */
  names: readonly string[];
  bold: readonly string[];
  /** The average widths of its letters, as a part of the font size. */
  width: number;
  boldWidth: number;
}

/** Measured as the web fonts were, each in its own file. */
const localFaces: Record<LocalFont, LocalFace> = {
  // Linux has Liberation Sans in its place, whose letters are as wide.
  Arial: {
    names: ["Arial", "ArialMT", "Liberation Sans", "LiberationSans"],
    bold: ["Arial Bold", "Arial-BoldMT", "Liberation Sans Bold", "LiberationSans-Bold"],
    width: 913 / 2048,
    boldWidth: 983 / 2048,
  },
  "Helvetica Neue": {
    names: ["Helvetica Neue", "HelveticaNeue"],
    bold: ["Helvetica Neue Bold", "HelveticaNeue-Bold"],
    width: 0.45,
    boldWidth: 0.48,
  },
  Roboto: {
    names: ["Roboto", "Roboto-Regular"],
    bold: ["Roboto Bold", "Roboto-Bold"],
    width: 911 / 2048,
    boldWidth: 926 / 2048,
  },
  Georgia: {
    names: ["Georgia"],
    bold: ["Georgia Bold", "Georgia-Bold"],
    width: 913 / 2048,
    boldWidth: 1062 / 2048,
  },
  // Linux has Liberation Serif in its place, whose letters are as wide.
  "Times New Roman": {
    names: ["Times New Roman", "TimesNewRomanPSMT", "Liberation Serif", "LiberationSerif"],
    bold: [
      "Times New Roman Bold",
      "TimesNewRomanPS-BoldMT",
      "Liberation Serif Bold",
      "LiberationSerif-Bold",
    ],
    width: 832 / 2048,
    boldWidth: 886 / 2048,
  },
  "Noto Serif": {
    names: ["Noto Serif", "Noto Serif Regular", "NotoSerif-Regular"],
    bold: ["Noto Serif Bold", "NotoSerif-Bold"],
    width: 0.481,
    boldWidth: 0.512,
  },
  Consolas: {
    names: ["Consolas"],
    bold: ["Consolas Bold", "Consolas-Bold"],
    width: 1126 / 2048,
    boldWidth: 1126 / 2048,
  },
  "Courier New": {
    names: ["Courier New", "CourierNewPSMT"],
    bold: ["Courier New Bold", "CourierNewPS-BoldMT"],
    width: 1229 / 2048,
    boldWidth: 1229 / 2048,
  },
  Menlo: {
    names: ["Menlo Regular", "Menlo-Regular"],
    bold: ["Menlo Bold", "Menlo-Bold"],
    width: 1233 / 2048,
    boldWidth: 1233 / 2048,
  },
  "Roboto Mono": {
    names: ["Roboto Mono", "Roboto Mono Regular", "RobotoMono-Regular"],
    bold: ["Roboto Mono Bold", "RobotoMono-Bold"],
    width: 1229 / 2048,
    boldWidth: 1229 / 2048,
  },
};

const classes = {
  sans: {
    from: ["Arial", "Helvetica Neue", "Roboto"],
    generic: "ui-sans-serif, system-ui, sans-serif",
  },
  serif: {
    from: ["Georgia", "Times New Roman", "Noto Serif"],
    generic: "ui-serif, Georgia, serif",
  },
  mono: {
    // Not Courier New, whose small letters are lower than those of any font for code: where `font-size-adjust` makes
    // small letters equally high, as Code does, its lines would be a third too long.
    from: ["Consolas", "Menlo", "Roboto Mono"],
    generic: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
} as const satisfies Record<FontMetrics["class"], { from: readonly LocalFont[]; generic: string }>;

/** A name between quotes, whatever is in it. `<` is written out, so that it can't end a style element. */
const quoted = (name: string) =>
  `"${name.replace(/["\\<\n\r\f]/g, (sign) => `\\${sign.charCodeAt(0).toString(16)} `)}"`;

const percent = (part: number) => `${Number((part * 100).toFixed(2))}%`;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function warn(message: string) {
  try {
    if (process.env.NODE_ENV !== "production") console.warn(`Glowyx UI: ${message}`);
  } catch {
    // A page without a bundler has no `process`: it is somebody's finished page.
  }
}

interface Run {
  from: number;
  to: number;
  /** Whether the bold of the local font stands in for it. */
  isBold: boolean;
  width: number | undefined;
}

/** All weights from thin to black, those together that are equally wide. */
function runsOf({ averageWidth, boldWidth, widths }: FontMetrics): Run[] {
  const widthAt = (weight: number): number | undefined => {
    if (weight === 400) return averageWidth;
    if (weight === 700) return boldWidth;
    const inwards = weight < 400 || weight === 600 ? 100 : -100;
    return widths?.[weight] ?? widthAt(weight + inwards);
  };
  const runs: Run[] = [];
  for (let weight = 100; weight <= 900; weight += 100) {
    const isBold = weight >= 600;
    const width = widthAt(weight);
    const last = runs.at(-1);
    if (last && last.isBold === isBold && last.width === width) last.to = weight;
    else runs.push({ from: weight, to: weight, isBold, width });
  }
  return runs;
}

/** A function, since `fontFallbacks["toString"]` is something too. */
const known = (id: string) => (Object.hasOwn(fontFallbacks, id) ? fontFallbacks[id] : undefined);

/**
 * A stand-in for a font, named `"<Family> Fallback"`: its CSS, and the `font-family` that uses it. Pass the
 * id of a font from Font List, or the metrics of a font of your own.
 */
export function fontFallbackCss(
  font: string | FontMetrics,
  options: FontFallbackOptions = {},
): FontFallback {
  const metrics = typeof font === "string" ? known(font) : font;
  if (!metrics) {
    warn(
      `fontFallbackCss doesn't know the font "${font}". Pass an id such as "font-inter", or the font's own metrics.`,
    );
    const { generic } = classes.sans;
    return {
      css: "",
      fontFamily: options.family ? `${quoted(options.family)}, ${generic}` : generic,
    };
  }
  const { from, generic } = classes[metrics.class];
  const family = options.family ?? metrics.family;
  const faces = (options.from ?? from).filter((name) => {
    const measured = Object.hasOwn(localFaces, name);
    if (!measured) warn(`fontFallbackCss has no measures of "${name}".`);
    return measured;
  });
  if (metrics.standIn === false || faces.length === 0)
    return { css: "", fontFamily: `${quoted(family)}, ${generic}` };

  const standIn = quoted(`${family.replace(/ Variable$/, "")} Fallback`);
  const { ascent, descent, lineGap, unitsPerEm, averageWidth, boldWidth } = metrics;

  const rule = (names: readonly string[], weight: string, web?: number, local = 1) => {
    // The letters are scaled by this, and so are the heights, which would then be wrong by as much.
    const size = web ? web / unitsPerEm / local : 1;
    const height = (value: number) => percent(Math.abs(value) / unitsPerEm / size);
    return [
      "@font-face {",
      `  font-family: ${standIn};`,
      `  src: ${names.map((name) => `local(${quoted(name)})`).join(", ")};`,
      `  font-weight: ${weight};`,
      ...(web ? [`  size-adjust: ${percent(size)};`] : []),
      `  ascent-override: ${height(ascent)};`,
      `  descent-override: ${height(descent)};`,
      `  line-gap-override: ${height(lineGap)};`,
      "}",
    ].join("\n");
  };
  const runs = runsOf(metrics);
  // Of two rules for the same name a browser takes the last whose font it finds, so the best one ends the list.
  const css = [...faces].reverse().flatMap((name) => {
    const { names, bold, width, boldWidth: localBold } = localFaces[name];
    if (averageWidth && !boldWidth) return rule(names, "100 900", averageWidth, width);
    return runs.map(({ from, to, isBold, width: web }) =>
      rule(
        isBold ? bold : names,
        from === to ? `${from}` : `${from} ${to}`,
        web,
        isBold ? localBold : width,
      ),
    );
  });
  return { css: `${css.join("\n")}\n`, fontFamily: `${quoted(family)}, ${standIn}, ${generic}` };
}

// Written by `node scripts/fonts/write.ts` from the fonts' files. Don't edit what follows.

/** The metrics of every font in Font List, by its id. */
// biome-ignore format: one to a line, so that a change shows as one.
export const fontFallbacks: Readonly<Record<string, FontMetrics>> = {
  "font-abeezee": { family: "ABeeZee", class: "sans", ascent: 920, descent: -262, lineGap: 0, unitsPerEm: 1000, averageWidth: 481 },
  "font-albert-sans": { family: "Albert Sans Variable", class: "sans", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 463, boldWidth: 469 },
  "font-alef": { family: "Alef", class: "sans", ascent: 2067, descent: -722, lineGap: 0, unitsPerEm: 2048 },
  "font-alegreya-sans": { family: "Alegreya Sans", class: "sans", ascent: 900, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 387, boldWidth: 397 },
  "font-alexandria": { family: "Alexandria Variable", class: "sans", ascent: 968, descent: -251, lineGap: 0, unitsPerEm: 1000 },
  "font-almarai": { family: "Almarai", class: "sans", ascent: 905, descent: -211, lineGap: 0, unitsPerEm: 1000 },
  "font-alumni-sans": { family: "Alumni Sans Variable", class: "sans", ascent: 900, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 300, boldWidth: 314 },
  "font-andika": { family: "Andika", class: "sans", ascent: 2500, descent: -800, lineGap: 0, unitsPerEm: 2048, averageWidth: 958, boldWidth: 1006 },
  "font-antonio": { family: "Antonio Variable", class: "sans", ascent: 2365, descent: -285, lineGap: 0, unitsPerEm: 2048, averageWidth: 765, boldWidth: 791 },
  "font-anybody": { family: "Anybody Variable", class: "sans", ascent: 1590, descent: -480, lineGap: 0, unitsPerEm: 2000, averageWidth: 983, boldWidth: 1098, widths: { 300: 915, 900: 1197 } },
  "font-archivo": { family: "Archivo Variable", class: "sans", ascent: 878, descent: -210, lineGap: 0, unitsPerEm: 1000, averageWidth: 440, boldWidth: 472, widths: { 900: 528 } },
  "font-arimo": { family: "Arimo Variable", class: "sans", ascent: 1854, descent: -434, lineGap: 67, unitsPerEm: 2048, averageWidth: 913, boldWidth: 983 },
  "font-arsenal": { family: "Arsenal", class: "sans", ascent: 1000, descent: -254, lineGap: 0, unitsPerEm: 1000, averageWidth: 399, boldWidth: 425 },
  "font-asap": { family: "Asap Variable", class: "sans", ascent: 934, descent: -212, lineGap: 0, unitsPerEm: 1000, averageWidth: 442, boldWidth: 442 },
  "font-assistant": { family: "Assistant Variable", class: "sans", ascent: 1021, descent: -287, lineGap: 0, unitsPerEm: 1000 },
  "font-atkinson-hyperlegible-next": { family: "Atkinson Hyperlegible Next Variable", class: "sans", ascent: 984, descent: -316, lineGap: 0, unitsPerEm: 1000, averageWidth: 444, boldWidth: 478 },
  "font-b612": { family: "B612", class: "sans", ascent: 1930, descent: -500, lineGap: 0, unitsPerEm: 2000, averageWidth: 977, boldWidth: 977 },
  "font-biz-udpgothic": { family: "BIZ UDPGothic", class: "sans", ascent: 1802, descent: -246, lineGap: 0, unitsPerEm: 2048, standIn: false },
  "font-bai-jamjuree": { family: "Bai Jamjuree", class: "sans", ascent: 1000, descent: -250, lineGap: 0, unitsPerEm: 1000 },
  "font-barlow": { family: "Barlow", class: "sans", ascent: 1000, descent: -200, lineGap: 0, unitsPerEm: 1000, averageWidth: 431, boldWidth: 444 },
  "font-be-vietnam-pro": { family: "Be Vietnam Pro", class: "sans", ascent: 1000, descent: -265, lineGap: 0, unitsPerEm: 1000, averageWidth: 492, boldWidth: 511 },
  "font-bricolage-grotesque": { family: "Bricolage Grotesque Variable", class: "sans", ascent: 930, descent: -270, lineGap: 0, unitsPerEm: 1000, averageWidth: 470, boldWidth: 489 },
  "font-cabin": { family: "Cabin Variable", class: "sans", ascent: 1930, descent: -500, lineGap: 0, unitsPerEm: 2000, averageWidth: 844, boldWidth: 863 },
  "font-cairo": { family: "Cairo Variable", class: "sans", ascent: 1303, descent: -571, lineGap: 0, unitsPerEm: 1000 },
  "font-cal-sans": { family: "Cal Sans", class: "sans", ascent: 2000, descent: -600, lineGap: 0, unitsPerEm: 2000, averageWidth: 947 },
  "font-cantarell": { family: "Cantarell", class: "sans", ascent: 2240, descent: -660, lineGap: 0, unitsPerEm: 2048, averageWidth: 957, boldWidth: 1084 },
  "font-carlito": { family: "Carlito", class: "sans", ascent: 1950, descent: -550, lineGap: 0, unitsPerEm: 2048, averageWidth: 840, boldWidth: 859 },
  "font-catamaran": { family: "Catamaran Variable", class: "sans", ascent: 1100, descent: -540, lineGap: 0, unitsPerEm: 1000 },
  "font-chakra-petch": { family: "Chakra Petch", class: "sans", ascent: 992, descent: -308, lineGap: 0, unitsPerEm: 1000 },
  "font-changa": { family: "Changa Variable", class: "sans", ascent: 1227, descent: -613, lineGap: 0, unitsPerEm: 1000 },
  "font-chiron-hei-hk": { family: "Chiron Hei HK Variable", class: "sans", ascent: 970, descent: -210, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-chivo": { family: "Chivo Variable", class: "sans", ascent: 940, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 478, boldWidth: 486 },
  "font-commissioner": { family: "Commissioner Variable", class: "sans", ascent: 2034, descent: -412, lineGap: 0, unitsPerEm: 2000, averageWidth: 901, boldWidth: 917 },
  "font-dm-sans": { family: "DM Sans Variable", class: "sans", ascent: 992, descent: -310, lineGap: 0, unitsPerEm: 1000, averageWidth: 466, boldWidth: 493 },
  "font-didact-gothic": { family: "Didact Gothic", class: "sans", ascent: 1046, descent: -265, lineGap: 0, unitsPerEm: 1000, averageWidth: 423 },
  "font-dosis": { family: "Dosis Variable", class: "sans", ascent: 1027, descent: -237, lineGap: 0, unitsPerEm: 1000, averageWidth: 377, boldWidth: 406 },
  "font-epilogue": { family: "Epilogue Variable", class: "sans", ascent: 1580, descent: -470, lineGap: 0, unitsPerEm: 2000, averageWidth: 990, boldWidth: 1034 },
  "font-estedad": { family: "Estedad Variable", class: "sans", ascent: 1025, descent: -500, lineGap: 0, unitsPerEm: 1000 },
  "font-exo-2": { family: "Exo 2 Variable", class: "sans", ascent: 999, descent: -201, lineGap: 0, unitsPerEm: 1000, averageWidth: 455, boldWidth: 475 },
  "font-familjen-grotesk": { family: "Familjen Grotesk Variable", class: "sans", ascent: 1230, descent: -270, lineGap: 0, unitsPerEm: 1200, averageWidth: 506, boldWidth: 533 },
  "font-figtree": { family: "Figtree Variable", class: "sans", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 449, boldWidth: 463 },
  "font-fira-sans": { family: "Fira Sans", class: "sans", ascent: 935, descent: -265, lineGap: 0, unitsPerEm: 1000, averageWidth: 458, boldWidth: 459 },
  "font-fjalla-one": { family: "Fjalla One", class: "sans", ascent: 2066, descent: -508, lineGap: 0, unitsPerEm: 2048, averageWidth: 798 },
  "font-funnel-sans": { family: "Funnel Sans Variable", class: "sans", ascent: 1200, descent: -300, lineGap: 0, unitsPerEm: 1200, averageWidth: 541, boldWidth: 551 },
  "font-gabarito": { family: "Gabarito Variable", class: "sans", ascent: 940, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 442, boldWidth: 451 },
  "font-gayathri": { family: "Gayathri", class: "sans", ascent: 1500, descent: -1000, lineGap: 0, unitsPerEm: 2048 },
  "font-geist": { family: "Geist Variable", class: "sans", ascent: 1005, descent: -295, lineGap: 0, unitsPerEm: 1000, averageWidth: 467, boldWidth: 499 },
  "font-geologica": { family: "Geologica Variable", class: "sans", ascent: 1950, descent: -550, lineGap: 0, unitsPerEm: 2000, averageWidth: 964, boldWidth: 1006 },
  "font-golos-text": { family: "Golos Text Variable", class: "sans", ascent: 980, descent: -220, lineGap: 0, unitsPerEm: 1000, averageWidth: 484, boldWidth: 490 },
  "font-google-sans-flex": { family: "Google Sans Flex Variable", class: "sans", ascent: 1932, descent: -572, lineGap: 0, unitsPerEm: 2000, averageWidth: 903, boldWidth: 983 },
  "font-gothic-a1": { family: "Gothic A1", class: "sans", ascent: 817, descent: -207, lineGap: 256, unitsPerEm: 1024, standIn: false },
  "font-gowun-dodum": { family: "Gowun Dodum", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-hanken-grotesk": { family: "Hanken Grotesk Variable", class: "sans", ascent: 1000, descent: -303, lineGap: 0, unitsPerEm: 1000, averageWidth: 450, boldWidth: 457 },
  "font-heebo": { family: "Heebo Variable", class: "sans", ascent: 2146, descent: -862, lineGap: 0, unitsPerEm: 2048 },
  "font-hind": { family: "Hind", class: "sans", ascent: 1055, descent: -546, lineGap: 0, unitsPerEm: 1000 },
  "font-hind-guntur": { family: "Hind Guntur", class: "sans", ascent: 1115, descent: -773, lineGap: 0, unitsPerEm: 1000 },
  "font-hind-madurai": { family: "Hind Madurai", class: "sans", ascent: 982, descent: -398, lineGap: 0, unitsPerEm: 1000 },
  "font-hind-mysuru": { family: "Hind Mysuru", class: "sans", ascent: 989, descent: -725, lineGap: 0, unitsPerEm: 1000 },
  "font-hind-siliguri": { family: "Hind Siliguri", class: "sans", ascent: 1116, descent: -501, lineGap: 0, unitsPerEm: 1000 },
  "font-hind-vadodara": { family: "Hind Vadodara", class: "sans", ascent: 1125, descent: -373, lineGap: 0, unitsPerEm: 1000 },
  "font-host-grotesk": { family: "Host Grotesk Variable", class: "sans", ascent: 1015, descent: -315, lineGap: 0, unitsPerEm: 1000, averageWidth: 468, boldWidth: 468 },
  "font-huninn": { family: "Huninn", class: "sans", ascent: 940, descent: -180, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-ibm-plex-sans": { family: "IBM Plex Sans Variable", class: "sans", ascent: 1025, descent: -275, lineGap: 0, unitsPerEm: 1000, averageWidth: 451, boldWidth: 473 },
  "font-ibm-plex-sans-arabic": { family: "IBM Plex Sans Arabic", class: "sans", ascent: 1085, descent: -415, lineGap: 0, unitsPerEm: 1000 },
  "font-ibm-plex-sans-thai-looped": { family: "IBM Plex Sans Thai Looped", class: "sans", ascent: 1116, descent: -534, lineGap: 0, unitsPerEm: 1000 },
  "font-inclusive-sans": { family: "Inclusive Sans Variable", class: "sans", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 477 },
  "font-instrument-sans": { family: "Instrument Sans Variable", class: "sans", ascent: 970, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 458, boldWidth: 478 },
  "font-inter": { family: "Inter Variable", class: "sans", ascent: 1984, descent: -494, lineGap: 0, unitsPerEm: 2048, averageWidth: 978, boldWidth: 1008 },
  "font-josefin-sans": { family: "Josefin Sans Variable", class: "sans", ascent: 750, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 456, boldWidth: 485, widths: { 300: 429 } },
  "font-jost": { family: "Jost Variable", class: "sans", ascent: 1070, descent: -375, lineGap: 0, unitsPerEm: 1000, averageWidth: 428, boldWidth: 472, widths: { 900: 499 } },
  "font-julius-sans-one": { family: "Julius Sans One", class: "sans", ascent: 863, descent: -228, lineGap: 0, unitsPerEm: 1000, averageWidth: 556 },
  "font-k2d": { family: "K2D", class: "sans", ascent: 1048, descent: -252, lineGap: 0, unitsPerEm: 1000 },
  "font-kanit": { family: "Kanit", class: "sans", ascent: 1100, descent: -395, lineGap: 0, unitsPerEm: 1000 },
  "font-kantumruy-pro": { family: "Kantumruy Pro Variable", class: "sans", ascent: 920, descent: -260, lineGap: 0, unitsPerEm: 1000 },
  "font-karla": { family: "Karla Variable", class: "sans", ascent: 1834, descent: -504, lineGap: 0, unitsPerEm: 2000, averageWidth: 913, boldWidth: 957 },
  "font-kosugi-maru": { family: "Kosugi Maru", class: "sans", ascent: 901, descent: -123, lineGap: 0, unitsPerEm: 1024, standIn: false },
  "font-kumbh-sans": { family: "Kumbh Sans Variable", class: "sans", ascent: 2020, descent: -520, lineGap: 0, unitsPerEm: 2048, averageWidth: 954, boldWidth: 969 },
  "font-line-seed-jp": { family: "LINE Seed JP", class: "sans", ascent: 932, descent: -168, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-lxgw-marker-gothic": { family: "LXGW Marker Gothic", class: "sans", ascent: 982, descent: -198, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-lato": { family: "Lato", class: "sans", ascent: 1974, descent: -426, lineGap: 0, unitsPerEm: 2000, averageWidth: 871, boldWidth: 891 },
  "font-league-gothic": { family: "League Gothic", class: "sans", ascent: 1935, descent: -465, lineGap: 0, unitsPerEm: 2000, averageWidth: 528 },
  "font-league-spartan": { family: "League Spartan Variable", class: "sans", ascent: 1400, descent: -440, lineGap: 0, unitsPerEm: 2000, averageWidth: 827, boldWidth: 886 },
  "font-lexend": { family: "Lexend Variable", class: "sans", ascent: 1000, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 490, boldWidth: 519 },
  "font-libre-franklin": { family: "Libre Franklin Variable", class: "sans", ascent: 966, descent: -246, lineGap: 0, unitsPerEm: 1000, averageWidth: 465, boldWidth: 481 },
  "font-m-plus-1p": { family: "M PLUS 1p", class: "sans", ascent: 1075, descent: -320, lineGap: 90, unitsPerEm: 1000, standIn: false },
  "font-mandali": { family: "Mandali", class: "sans", ascent: 1087, descent: -475, lineGap: 0, unitsPerEm: 790 },
  "font-manjari": { family: "Manjari", class: "sans", ascent: 1500, descent: -750, lineGap: 0, unitsPerEm: 2048 },
  "font-manrope": { family: "Manrope Variable", class: "sans", ascent: 2132, descent: -600, lineGap: 0, unitsPerEm: 2000, averageWidth: 920, boldWidth: 971 },
  "font-maven-pro": { family: "Maven Pro Variable", class: "sans", ascent: 965, descent: -210, lineGap: 0, unitsPerEm: 1000, averageWidth: 462, boldWidth: 487 },
  "font-menbere": { family: "Menbere Variable", class: "sans", ascent: 1229, descent: -338, lineGap: 0, unitsPerEm: 1000 },
  "font-merriweather-sans": { family: "Merriweather Sans Variable", class: "sans", ascent: 1968, descent: -546, lineGap: 0, unitsPerEm: 2000, averageWidth: 949, boldWidth: 985 },
  "font-miriam-libre": { family: "Miriam Libre Variable", class: "sans", ascent: 969, descent: -344, lineGap: 0, unitsPerEm: 1000 },
  "font-mitr": { family: "Mitr", class: "sans", ascent: 1150, descent: -420, lineGap: 0, unitsPerEm: 1000 },
  "font-mona-sans": { family: "Mona Sans Variable", class: "sans", ascent: 1090, descent: -320, lineGap: 0, unitsPerEm: 1000, averageWidth: 464, boldWidth: 488 },
  "font-montserrat": { family: "Montserrat Variable", class: "sans", ascent: 968, descent: -251, lineGap: 0, unitsPerEm: 1000, averageWidth: 503, boldWidth: 530 },
  "font-mozilla-text": { family: "Mozilla Text Variable", class: "sans", ascent: 945, descent: -255, lineGap: 0, unitsPerEm: 1000, averageWidth: 494, boldWidth: 494 },
  "font-mukta": { family: "Mukta", class: "sans", ascent: 1130, descent: -532, lineGap: 0, unitsPerEm: 1000 },
  "font-mukta-mahee": { family: "Mukta Mahee", class: "sans", ascent: 1130, descent: -532, lineGap: 0, unitsPerEm: 1000 },
  "font-mulish": { family: "Mulish Variable", class: "sans", ascent: 1005, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 464, boldWidth: 482 },
  "font-nanum-gothic": { family: "Nanum Gothic", class: "sans", ascent: 844, descent: -156, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-national-park": { family: "National Park Variable", class: "sans", ascent: 1030, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 445, boldWidth: 483 },
  "font-noto-kufi-arabic": { family: "Noto Kufi Arabic Variable", class: "sans", ascent: 1282, descent: -615, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans": { family: "Noto Sans Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000, averageWidth: 474, boldWidth: 503 },
  "font-noto-sans-adlam": { family: "Noto Sans Adlam Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-arabic": { family: "Noto Sans Arabic Variable", class: "sans", ascent: 1374, descent: -738, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-armenian": { family: "Noto Sans Armenian Variable", class: "sans", ascent: 1068, descent: -292, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-bengali": { family: "Noto Sans Bengali Variable", class: "sans", ascent: 917, descent: -408, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-canadian-aboriginal": { family: "Noto Sans Canadian Aboriginal Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-cherokee": { family: "Noto Sans Cherokee Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-devanagari": { family: "Noto Sans Devanagari Variable", class: "sans", ascent: 896, descent: -408, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-ethiopic": { family: "Noto Sans Ethiopic Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-georgian": { family: "Noto Sans Georgian Variable", class: "sans", ascent: 1068, descent: -292, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-gujarati": { family: "Noto Sans Gujarati Variable", class: "sans", ascent: 896, descent: -408, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-gurmukhi": { family: "Noto Sans Gurmukhi Variable", class: "sans", ascent: 896, descent: -408, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-hebrew": { family: "Noto Sans Hebrew Variable", class: "sans", ascent: 1068, descent: -292, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-jp": { family: "Noto Sans JP Variable", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-sans-javanese": { family: "Noto Sans Javanese Variable", class: "sans", ascent: 1120, descent: -916, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-kr": { family: "Noto Sans KR Variable", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-sans-kannada": { family: "Noto Sans Kannada Variable", class: "sans", ascent: 809, descent: -540, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-khmer": { family: "Noto Sans Khmer Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-lao": { family: "Noto Sans Lao Variable", class: "sans", ascent: 1183, descent: -462, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-malayalam": { family: "Noto Sans Malayalam Variable", class: "sans", ascent: 864, descent: -383, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-meetei-mayek": { family: "Noto Sans Meetei Mayek Variable", class: "sans", ascent: 1069, descent: -321, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-myanmar": { family: "Noto Sans Myanmar Variable", class: "sans", ascent: 1324, descent: -860, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-oriya": { family: "Noto Sans Oriya Variable", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-sc": { family: "Noto Sans SC Variable", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-sans-sinhala": { family: "Noto Sans Sinhala Variable", class: "sans", ascent: 1011, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-syriac": { family: "Noto Sans Syriac Variable", class: "sans", ascent: 926, descent: -486, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-tc": { family: "Noto Sans TC Variable", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-sans-tamil": { family: "Noto Sans Tamil Variable", class: "sans", ascent: 870, descent: -370, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-telugu": { family: "Noto Sans Telugu Variable", class: "sans", ascent: 869, descent: -483, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-thaana": { family: "Noto Sans Thaana Variable", class: "sans", ascent: 1069, descent: -424, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-thai": { family: "Noto Sans Thai Variable", class: "sans", ascent: 1061, descent: -450, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-sans-tifinagh": { family: "Noto Sans Tifinagh", class: "sans", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-nunito": { family: "Nunito Variable", class: "sans", ascent: 1011, descent: -353, lineGap: 0, unitsPerEm: 1000, averageWidth: 452, boldWidth: 470 },
  "font-nunito-sans": { family: "Nunito Sans Variable", class: "sans", ascent: 1011, descent: -353, lineGap: 0, unitsPerEm: 1000, averageWidth: 452, boldWidth: 470 },
  "font-onest": { family: "Onest Variable", class: "sans", ascent: 970, descent: -305, lineGap: 0, unitsPerEm: 1000, averageWidth: 469, boldWidth: 483 },
  "font-open-sans": { family: "Open Sans Variable", class: "sans", ascent: 2189, descent: -600, lineGap: 0, unitsPerEm: 2048, averageWidth: 960, boldWidth: 1030 },
  "font-outfit": { family: "Outfit Variable", class: "sans", ascent: 1000, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 445, boldWidth: 461 },
  "font-overpass": { family: "Overpass Variable", class: "sans", ascent: 1766, descent: -766, lineGap: 0, unitsPerEm: 2000, averageWidth: 898, boldWidth: 942 },
  "font-oxygen": { family: "Oxygen", class: "sans", ascent: 2103, descent: -483, lineGap: 0, unitsPerEm: 2048, averageWidth: 923, boldWidth: 977 },
  "font-pt-sans": { family: "PT Sans", class: "sans", ascent: 1018, descent: -276, lineGap: 0, unitsPerEm: 1000, averageWidth: 431, boldWidth: 431 },
  "font-padauk": { family: "Padauk", class: "sans", ascent: 1010, descent: -500, lineGap: 0, unitsPerEm: 1024 },
  "font-parkinsans": { family: "Parkinsans Variable", class: "sans", ascent: 1050, descent: -350, lineGap: 0, unitsPerEm: 1000, averageWidth: 505, boldWidth: 518 },
  "font-philosopher": { family: "Philosopher", class: "sans", ascent: 900, descent: -220, lineGap: 0, unitsPerEm: 1000, averageWidth: 427, boldWidth: 444 },
  "font-plus-jakarta-sans": { family: "Plus Jakarta Sans Variable", class: "sans", ascent: 1038, descent: -222, lineGap: 0, unitsPerEm: 1000, averageWidth: 468, boldWidth: 484 },
  "font-poppins": { family: "Poppins", class: "sans", ascent: 1050, descent: -350, lineGap: 100, unitsPerEm: 1000, averageWidth: 500, boldWidth: 515 },
  "font-prompt": { family: "Prompt", class: "sans", ascent: 1090, descent: -422, lineGap: 0, unitsPerEm: 1000 },
  "font-public-sans": { family: "Public Sans Variable", class: "sans", ascent: 1900, descent: -450, lineGap: 0, unitsPerEm: 2000, averageWidth: 935, boldWidth: 959 },
  "font-quattrocento-sans": { family: "Quattrocento Sans", class: "sans", ascent: 848, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 433, boldWidth: 435 },
  "font-questrial": { family: "Questrial", class: "sans", ascent: 820, descent: -210, lineGap: 0, unitsPerEm: 1000, averageWidth: 444 },
  "font-quicksand": { family: "Quicksand Variable", class: "sans", ascent: 1000, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 465, boldWidth: 489 },
  "font-radio-canada": { family: "Radio Canada Variable", class: "sans", ascent: 945, descent: -255, lineGap: 0, unitsPerEm: 1000, averageWidth: 466, boldWidth: 485 },
  "font-rajdhani": { family: "Rajdhani", class: "sans", ascent: 930, descent: -346, lineGap: 0, unitsPerEm: 1000, averageWidth: 406, boldWidth: 415 },
  "font-raleway": { family: "Raleway Variable", class: "sans", ascent: 940, descent: -234, lineGap: 0, unitsPerEm: 1000, averageWidth: 463, boldWidth: 481 },
  "font-readex-pro": { family: "Readex Pro Variable", class: "sans", ascent: 1000, descent: -250, lineGap: 0, unitsPerEm: 1000 },
  "font-recursive": { family: "Recursive Variable", class: "sans", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 510, boldWidth: 510 },
  "font-red-hat-display": { family: "Red Hat Display Variable", class: "sans", ascent: 1018, descent: -305, lineGap: 0, unitsPerEm: 1000, averageWidth: 442, boldWidth: 464 },
  "font-red-hat-text": { family: "Red Hat Text Variable", class: "sans", ascent: 1018, descent: -305, lineGap: 0, unitsPerEm: 1000, averageWidth: 447, boldWidth: 495, widths: { 600: 469 } },
  "font-reddit-sans": { family: "Reddit Sans Variable", class: "sans", ascent: 2068, descent: -592, lineGap: 0, unitsPerEm: 2048, averageWidth: 918, boldWidth: 954 },
  "font-roboto": { family: "Roboto Variable", class: "sans", ascent: 1900, descent: -500, lineGap: 0, unitsPerEm: 2048, averageWidth: 911, boldWidth: 926 },
  "font-roboto-condensed": { family: "Roboto Condensed Variable", class: "sans", ascent: 1900, descent: -500, lineGap: 0, unitsPerEm: 2048, averageWidth: 811, boldWidth: 826 },
  "font-roboto-flex": { family: "Roboto Flex Variable", class: "sans", ascent: 1900, descent: -500, lineGap: 0, unitsPerEm: 2048, averageWidth: 908 },
  "font-rubik": { family: "Rubik Variable", class: "sans", ascent: 935, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 468, boldWidth: 501, widths: { 900: 528 } },
  "font-suse": { family: "SUSE Variable", class: "sans", ascent: 980, descent: -280, lineGap: 0, unitsPerEm: 1000, averageWidth: 440, boldWidth: 452 },
  "font-saira": { family: "Saira Variable", class: "sans", ascent: 1135, descent: -439, lineGap: 0, unitsPerEm: 1000, averageWidth: 462, boldWidth: 475 },
  "font-sarabun": { family: "Sarabun", class: "sans", ascent: 1068, descent: -232, lineGap: 0, unitsPerEm: 1000 },
  "font-schibsted-grotesk": { family: "Schibsted Grotesk Variable", class: "sans", ascent: 2000, descent: -528, lineGap: 0, unitsPerEm: 2048, averageWidth: 954, boldWidth: 1003 },
  "font-secular-one": { family: "Secular One", class: "sans", ascent: 1022, descent: -433, lineGap: 0, unitsPerEm: 1000 },
  "font-signika": { family: "Signika Variable", class: "sans", ascent: 1880, descent: -584, lineGap: 0, unitsPerEm: 2000, averageWidth: 855, boldWidth: 874 },
  "font-sofia-sans": { family: "Sofia Sans Variable", class: "sans", ascent: 900, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 430, boldWidth: 436 },
  "font-sora": { family: "Sora Variable", class: "sans", ascent: 970, descent: -290, lineGap: 0, unitsPerEm: 1000, averageWidth: 507, boldWidth: 517 },
  "font-source-sans-3": { family: "Source Sans 3 Variable", class: "sans", ascent: 1024, descent: -400, lineGap: 0, unitsPerEm: 1000, averageWidth: 418, boldWidth: 443 },
  "font-space-grotesk": { family: "Space Grotesk Variable", class: "sans", ascent: 984, descent: -292, lineGap: 0, unitsPerEm: 1000, averageWidth: 489, boldWidth: 490 },
  "font-special-gothic": { family: "Special Gothic Variable", class: "sans", ascent: 1005, descent: -295, lineGap: 0, unitsPerEm: 1000, averageWidth: 423, boldWidth: 453 },
  "font-spline-sans": { family: "Spline Sans Variable", class: "sans", ascent: 1927, descent: -473, lineGap: 0, unitsPerEm: 2000, averageWidth: 904, boldWidth: 935 },
  "font-tajawal": { family: "Tajawal", class: "sans", ascent: 643, descent: -357, lineGap: 200, unitsPerEm: 1000 },
  "font-teko": { family: "Teko Variable", class: "sans", ascent: 958, descent: -475, lineGap: 0, unitsPerEm: 1000, averageWidth: 292, boldWidth: 392, widths: { 300: 266, 500: 321, 600: 354 } },
  "font-tenor-sans": { family: "Tenor Sans", class: "sans", ascent: 920, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 487 },
  "font-tiktok-sans": { family: "TikTok Sans Variable", class: "sans", ascent: 1000, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 427, boldWidth: 459 },
  "font-titillium-web": { family: "Titillium Web", class: "sans", ascent: 1133, descent: -388, lineGap: 0, unitsPerEm: 1000, averageWidth: 421, boldWidth: 435 },
  "font-ubuntu-sans": { family: "Ubuntu Sans Variable", class: "sans", ascent: 940, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 449, boldWidth: 472 },
  "font-urbanist": { family: "Urbanist Variable", class: "sans", ascent: 1900, descent: -500, lineGap: 0, unitsPerEm: 2000, averageWidth: 883, boldWidth: 918 },
  "font-varela-round": { family: "Varela Round", class: "sans", ascent: 918, descent: -286, lineGap: 0, unitsPerEm: 1000, averageWidth: 478 },
  "font-vazirmatn": { family: "Vazirmatn Variable", class: "sans", ascent: 2100, descent: -1100, lineGap: 0, unitsPerEm: 2048 },
  "font-wix-madefor-text": { family: "Wix Madefor Text Variable", class: "sans", ascent: 1008, descent: -252, lineGap: 0, unitsPerEm: 1000, averageWidth: 467, boldWidth: 482 },
  "font-work-sans": { family: "Work Sans Variable", class: "sans", ascent: 930, descent: -243, lineGap: 0, unitsPerEm: 1000, averageWidth: 499, boldWidth: 502, widths: { 300: 474 } },
  "font-yaldevi": { family: "Yaldevi Variable", class: "sans", ascent: 1060, descent: -256, lineGap: 0, unitsPerEm: 1000 },
  "font-yanone-kaffeesatz": { family: "Yanone Kaffeesatz Variable", class: "sans", ascent: 735, descent: -200, lineGap: 57, unitsPerEm: 1000, averageWidth: 308, boldWidth: 293, widths: { 300: 324 } },
  "font-ysabeau": { family: "Ysabeau Variable", class: "sans", ascent: 1054, descent: -289, lineGap: 0, unitsPerEm: 1000, averageWidth: 419, boldWidth: 427, widths: { 900: 450 } },
  "font-zen-kaku-gothic-new": { family: "Zen Kaku Gothic New", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-zen-maru-gothic": { family: "Zen Maru Gothic", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-abhaya-libre": { family: "Abhaya Libre", class: "serif", ascent: 860, descent: -348, lineGap: 0, unitsPerEm: 1024 },
  "font-abyssinica-sil": { family: "Abyssinica SIL", class: "serif", ascent: 2034, descent: -682, lineGap: 0, unitsPerEm: 2048 },
  "font-alegreya": { family: "Alegreya Variable", class: "serif", ascent: 1016, descent: -345, lineGap: 0, unitsPerEm: 1000, averageWidth: 410, boldWidth: 416 },
  "font-amiri": { family: "Amiri", class: "serif", ascent: 1124, descent: -634, lineGap: 0, unitsPerEm: 1000 },
  "font-andada-pro": { family: "Andada Pro Variable", class: "serif", ascent: 942, descent: -235, lineGap: 0, unitsPerEm: 1000, averageWidth: 461, boldWidth: 477 },
  "font-biz-udpmincho": { family: "BIZ UDPMincho", class: "serif", ascent: 1802, descent: -246, lineGap: 0, unitsPerEm: 2048, standIn: false },
  "font-baskervville": { family: "Baskervville Variable", class: "serif", ascent: 998, descent: -295, lineGap: 0, unitsPerEm: 1000, averageWidth: 444 },
  "font-battambang": { family: "Battambang", class: "serif", ascent: 2500, descent: -1200, lineGap: 0, unitsPerEm: 2048 },
  "font-bodoni-moda": { family: "Bodoni Moda Variable", class: "serif", ascent: 2250, descent: -800, lineGap: 0, unitsPerEm: 2000, averageWidth: 928, boldWidth: 980, widths: { 900: 1031 } },
  "font-bona-nova": { family: "Bona Nova", class: "serif", ascent: 932, descent: -268, lineGap: 0, unitsPerEm: 1000, averageWidth: 442, boldWidth: 466 },
  "font-brygada-1918": { family: "Brygada 1918 Variable", class: "serif", ascent: 920, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 467, boldWidth: 482 },
  "font-cactus-classical-serif": { family: "Cactus Classical Serif", class: "serif", ascent: 995, descent: -229, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-cardo": { family: "Cardo", class: "serif", ascent: 2028, descent: -745, lineGap: 0, unitsPerEm: 2048, averageWidth: 875, boldWidth: 951 },
  "font-castoro": { family: "Castoro Variable", class: "serif", ascent: 755, descent: -245, lineGap: 330, unitsPerEm: 1000, averageWidth: 451 },
  "font-chiron-sung-hk": { family: "Chiron Sung HK Variable", class: "serif", ascent: 970, descent: -210, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-chonburi": { family: "Chonburi", class: "serif", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000 },
  "font-cormorant-garamond": { family: "Cormorant Garamond Variable", class: "serif", ascent: 924, descent: -287, lineGap: 0, unitsPerEm: 1000, averageWidth: 394, boldWidth: 398 },
  "font-crimson-pro": { family: "Crimson Pro Variable", class: "serif", ascent: 918, descent: -220, lineGap: 0, unitsPerEm: 1024, averageWidth: 410, boldWidth: 437 },
  "font-dm-serif-display": { family: "DM Serif Display", class: "serif", ascent: 1036, descent: -335, lineGap: 0, unitsPerEm: 1000, averageWidth: 446 },
  "font-david-libre": { family: "David Libre", class: "serif", ascent: 1599, descent: -449, lineGap: 0, unitsPerEm: 2048 },
  "font-domine": { family: "Domine Variable", class: "serif", ascent: 900, descent: -240, lineGap: 0, unitsPerEm: 1000, averageWidth: 485, boldWidth: 495 },
  "font-eb-garamond": { family: "EB Garamond Variable", class: "serif", ascent: 1007, descent: -298, lineGap: 0, unitsPerEm: 1000, averageWidth: 385, boldWidth: 424 },
  "font-eczar": { family: "Eczar Variable", class: "serif", ascent: 1143, descent: -634, lineGap: 0, unitsPerEm: 1000, averageWidth: 438, boldWidth: 484 },
  "font-el-messiri": { family: "El Messiri Variable", class: "serif", ascent: 1019, descent: -544, lineGap: 0, unitsPerEm: 1000 },
  "font-faustina": { family: "Faustina Variable", class: "serif", ascent: 1043, descent: -217, lineGap: 0, unitsPerEm: 1000, averageWidth: 416, boldWidth: 440 },
  "font-forum": { family: "Forum", class: "serif", ascent: 856, descent: -248, lineGap: 0, unitsPerEm: 1000, averageWidth: 406 },
  "font-frank-ruhl-libre": { family: "Frank Ruhl Libre Variable", class: "serif", ascent: 957, descent: -334, lineGap: 0, unitsPerEm: 1000 },
  "font-fraunces": { family: "Fraunces Variable", class: "serif", ascent: 1956, descent: -510, lineGap: 0, unitsPerEm: 2000, averageWidth: 938, boldWidth: 1000 },
  "font-gfs-didot": { family: "GFS Didot", class: "serif", ascent: 947, descent: -277, lineGap: 25, unitsPerEm: 1000, averageWidth: 460 },
  "font-gelasio": { family: "Gelasio Variable", class: "serif", ascent: 1900, descent: -700, lineGap: 0, unitsPerEm: 2048, averageWidth: 913, boldWidth: 1062 },
  "font-gentium-plus": { family: "Gentium Plus", class: "serif", ascent: 2250, descent: -750, lineGap: 0, unitsPerEm: 2048, averageWidth: 846, boldWidth: 898 },
  "font-gloock": { family: "Gloock", class: "serif", ascent: 975, descent: -225, lineGap: 0, unitsPerEm: 1000, averageWidth: 467 },
  "font-gowun-batang": { family: "Gowun Batang", class: "serif", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-gulzar": { family: "Gulzar", class: "serif", ascent: 1500, descent: -1200, lineGap: 0, unitsPerEm: 1000 },
  "font-hahmlet": { family: "Hahmlet Variable", class: "serif", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-hanuman": { family: "Hanuman Variable", class: "serif", ascent: 2000, descent: -1000, lineGap: 0, unitsPerEm: 2048 },
  "font-ibm-plex-serif": { family: "IBM Plex Serif", class: "serif", ascent: 1025, descent: -275, lineGap: 0, unitsPerEm: 1000, averageWidth: 473, boldWidth: 496 },
  "font-im-fell-english": { family: "IM Fell English", class: "serif", ascent: 1854, descent: -744, lineGap: 0, unitsPerEm: 2048, averageWidth: 849 },
  "font-ibarra-real-nova": { family: "Ibarra Real Nova Variable", class: "serif", ascent: 950, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 422, boldWidth: 447 },
  "font-inria-serif": { family: "Inria Serif", class: "serif", ascent: 976, descent: -223, lineGap: 0, unitsPerEm: 1000, averageWidth: 462, boldWidth: 467 },
  "font-instrument-serif": { family: "Instrument Serif", class: "serif", ascent: 990, descent: -310, lineGap: 0, unitsPerEm: 1000, averageWidth: 341 },
  "font-kaisei-opti": { family: "Kaisei Opti", class: "serif", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-karma": { family: "Karma", class: "serif", ascent: 945, descent: -508, lineGap: 0, unitsPerEm: 1000 },
  "font-lateef": { family: "Lateef", class: "serif", ascent: 1937, descent: -1024, lineGap: 0, unitsPerEm: 2048 },
  "font-libertinus-serif": { family: "Libertinus Serif", class: "serif", ascent: 894, descent: -246, lineGap: 0, unitsPerEm: 1000, averageWidth: 413, boldWidth: 457 },
  "font-libre-baskerville": { family: "Libre Baskerville Variable", class: "serif", ascent: 970, descent: -270, lineGap: 0, unitsPerEm: 1000, averageWidth: 517, boldWidth: 530 },
  "font-libre-bodoni": { family: "Libre Bodoni Variable", class: "serif", ascent: 924, descent: -326, lineGap: 0, unitsPerEm: 1000, averageWidth: 450, boldWidth: 466 },
  "font-libre-caslon-display": { family: "Libre Caslon Display", class: "serif", ascent: 970, descent: -266, lineGap: 0, unitsPerEm: 1000, averageWidth: 374 },
  "font-libre-caslon-text": { family: "Libre Caslon Text", class: "serif", ascent: 970, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 478, boldWidth: 522 },
  "font-literata": { family: "Literata Variable", class: "serif", ascent: 1177, descent: -308, lineGap: 0, unitsPerEm: 1000, averageWidth: 480, boldWidth: 512, widths: { 900: 545 } },
  "font-lora": { family: "Lora Variable", class: "serif", ascent: 1006, descent: -274, lineGap: 0, unitsPerEm: 1000, averageWidth: 468, boldWidth: 482 },
  "font-marcellus": { family: "Marcellus", class: "serif", ascent: 1995, descent: -573, lineGap: 0, unitsPerEm: 2048, averageWidth: 936 },
  "font-markazi-text": { family: "Markazi Text Variable", class: "serif", ascent: 1718, descent: -740, lineGap: 0, unitsPerEm: 2048 },
  "font-martel": { family: "Martel", class: "serif", ascent: 1125, descent: -562, lineGap: 0, unitsPerEm: 1000 },
  "font-merriweather": { family: "Merriweather Variable", class: "serif", ascent: 984, descent: -273, lineGap: 0, unitsPerEm: 1000, averageWidth: 485, boldWidth: 499 },
  "font-nanum-myeongjo": { family: "Nanum Myeongjo", class: "serif", ascent: 819, descent: -205, lineGap: 256, unitsPerEm: 1024, standIn: false },
  "font-newsreader": { family: "Newsreader Variable", class: "serif", ascent: 1470, descent: -530, lineGap: 0, unitsPerEm: 2000, averageWidth: 857, boldWidth: 923 },
  "font-noticia-text": { family: "Noticia Text", class: "serif", ascent: 2202, descent: -593, lineGap: 0, unitsPerEm: 2048, averageWidth: 964, boldWidth: 998 },
  "font-noto-naskh-arabic": { family: "Noto Naskh Arabic Variable", class: "serif", ascent: 1069, descent: -634, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-nastaliq-urdu": { family: "Noto Nastaliq Urdu Variable", class: "serif", ascent: 1904, descent: -596, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-rashi-hebrew": { family: "Noto Rashi Hebrew Variable", class: "serif", ascent: 896, descent: -290, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif": { family: "Noto Serif Variable", class: "serif", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000, averageWidth: 481, boldWidth: 512 },
  "font-noto-serif-armenian": { family: "Noto Serif Armenian Variable", class: "serif", ascent: 1068, descent: -292, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-bengali": { family: "Noto Serif Bengali Variable", class: "serif", ascent: 1092, descent: -502, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-devanagari": { family: "Noto Serif Devanagari Variable", class: "serif", ascent: 930, descent: -625, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-display": { family: "Noto Serif Display Variable", class: "serif", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000, averageWidth: 476, boldWidth: 506 },
  "font-noto-serif-ethiopic": { family: "Noto Serif Ethiopic Variable", class: "serif", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-georgian": { family: "Noto Serif Georgian Variable", class: "serif", ascent: 1068, descent: -292, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-gujarati": { family: "Noto Serif Gujarati Variable", class: "serif", ascent: 997, descent: -450, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-gurmukhi": { family: "Noto Serif Gurmukhi Variable", class: "serif", ascent: 1006, descent: -428, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-hebrew": { family: "Noto Serif Hebrew Variable", class: "serif", ascent: 896, descent: -290, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-jp": { family: "Noto Serif JP Variable", class: "serif", ascent: 1151, descent: -286, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-serif-kr": { family: "Noto Serif KR Variable", class: "serif", ascent: 1151, descent: -286, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-serif-kannada": { family: "Noto Serif Kannada Variable", class: "serif", ascent: 910, descent: -710, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-khmer": { family: "Noto Serif Khmer Variable", class: "serif", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-lao": { family: "Noto Serif Lao Variable", class: "serif", ascent: 1174, descent: -482, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-malayalam": { family: "Noto Serif Malayalam Variable", class: "serif", ascent: 864, descent: -383, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-oriya": { family: "Noto Serif Oriya Variable", class: "serif", ascent: 917, descent: -492, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-sc": { family: "Noto Serif SC Variable", class: "serif", ascent: 1151, descent: -286, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-serif-sinhala": { family: "Noto Serif Sinhala Variable", class: "serif", ascent: 997, descent: -307, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-tc": { family: "Noto Serif TC Variable", class: "serif", ascent: 1151, descent: -286, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-noto-serif-tamil": { family: "Noto Serif Tamil Variable", class: "serif", ascent: 1069, descent: -492, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-telugu": { family: "Noto Serif Telugu Variable", class: "serif", ascent: 869, descent: -483, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-thai": { family: "Noto Serif Thai Variable", class: "serif", ascent: 1064, descent: -534, lineGap: 0, unitsPerEm: 1000 },
  "font-noto-serif-tibetan": { family: "Noto Serif Tibetan Variable", class: "serif", ascent: 1466, descent: -1349, lineGap: 0, unitsPerEm: 1000 },
  "font-nuosu-sil": { family: "Nuosu SIL", class: "serif", ascent: 2200, descent: -500, lineGap: 0, unitsPerEm: 2048 },
  "font-old-standard-tt": { family: "Old Standard TT", class: "serif", ascent: 762, descent: -238, lineGap: 236, unitsPerEm: 1000, averageWidth: 439, boldWidth: 451 },
  "font-pt-serif": { family: "PT Serif", class: "serif", ascent: 1039, descent: -286, lineGap: 0, unitsPerEm: 1000, averageWidth: 448, boldWidth: 484 },
  "font-petrona": { family: "Petrona Variable", class: "serif", ascent: 858, descent: -270, lineGap: 0, unitsPerEm: 1000, averageWidth: 434, boldWidth: 459, widths: { 900: 490 } },
  "font-piazzolla": { family: "Piazzolla Variable", class: "serif", ascent: 1110, descent: -310, lineGap: 0, unitsPerEm: 1000, averageWidth: 420, boldWidth: 431 },
  "font-platypi": { family: "Platypi Variable", class: "serif", ascent: 1125, descent: -251, lineGap: 0, unitsPerEm: 1000, averageWidth: 495, boldWidth: 523 },
  "font-playfair-display": { family: "Playfair Display Variable", class: "serif", ascent: 1082, descent: -251, lineGap: 0, unitsPerEm: 1000, averageWidth: 452, boldWidth: 463 },
  "font-prata": { family: "Prata", class: "serif", ascent: 993, descent: -362, lineGap: 0, unitsPerEm: 1000, averageWidth: 481 },
  "font-pridi": { family: "Pridi", class: "serif", ascent: 1100, descent: -450, lineGap: 0, unitsPerEm: 1000 },
  "font-quattrocento": { family: "Quattrocento", class: "serif", ascent: 848, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 452, boldWidth: 464 },
  "font-rasa": { family: "Rasa Variable", class: "serif", ascent: 728, descent: -272, lineGap: 218, unitsPerEm: 1000 },
  "font-roboto-serif": { family: "Roboto Serif Variable", class: "serif", ascent: 927, descent: -244, lineGap: 0, unitsPerEm: 1000, averageWidth: 487, boldWidth: 513 },
  "font-rozha-one": { family: "Rozha One", class: "serif", ascent: 998, descent: -422, lineGap: 0, unitsPerEm: 1000 },
  "font-rufina": { family: "Rufina", class: "serif", ascent: 945, descent: -290, lineGap: 0, unitsPerEm: 1000, averageWidth: 466, boldWidth: 473 },
  "font-stix-two-math": { family: "STIX Two Math", class: "serif", ascent: 762, descent: -238, lineGap: 250, unitsPerEm: 1000, standIn: false },
  "font-stix-two-text": { family: "STIX Two Text Variable", class: "serif", ascent: 762, descent: -238, lineGap: 250, unitsPerEm: 1000, averageWidth: 426, boldWidth: 471 },
  "font-scheherazade-new": { family: "Scheherazade New", class: "serif", ascent: 2750, descent: -1427, lineGap: 0, unitsPerEm: 2048 },
  "font-shippori-mincho": { family: "Shippori Mincho", class: "serif", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-sorts-mill-goudy": { family: "Sorts Mill Goudy", class: "serif", ascent: 960, descent: -478, lineGap: 0, unitsPerEm: 1000, averageWidth: 430 },
  "font-source-serif-4": { family: "Source Serif 4 Variable", class: "serif", ascent: 1036, descent: -335, lineGap: 0, unitsPerEm: 1000, averageWidth: 479, boldWidth: 494 },
  "font-spectral": { family: "Spectral", class: "serif", ascent: 1059, descent: -463, lineGap: 0, unitsPerEm: 1000, averageWidth: 446, boldWidth: 464 },
  "font-suez-one": { family: "Suez One", class: "serif", ascent: 987, descent: -319, lineGap: 0, unitsPerEm: 1000 },
  "font-suranna": { family: "Suranna", class: "serif", ascent: 1101, descent: -607, lineGap: 0, unitsPerEm: 780 },
  "font-taviraj": { family: "Taviraj", class: "serif", ascent: 1172, descent: -534, lineGap: 0, unitsPerEm: 1000 },
  "font-tiro-bangla": { family: "Tiro Bangla", class: "serif", ascent: 755, descent: -245, lineGap: 330, unitsPerEm: 1000 },
  "font-tiro-devanagari-hindi": { family: "Tiro Devanagari Hindi", class: "serif", ascent: 755, descent: -245, lineGap: 330, unitsPerEm: 1000 },
  "font-tiro-gurmukhi": { family: "Tiro Gurmukhi", class: "serif", ascent: 755, descent: -245, lineGap: 250, unitsPerEm: 1000 },
  "font-tiro-kannada": { family: "Tiro Kannada", class: "serif", ascent: 755, descent: -245, lineGap: 794, unitsPerEm: 1000 },
  "font-vollkorn": { family: "Vollkorn Variable", class: "serif", ascent: 952, descent: -441, lineGap: 0, unitsPerEm: 1000, averageWidth: 438, boldWidth: 473, widths: { 900: 506 } },
  "font-yeseva-one": { family: "Yeseva One", class: "serif", ascent: 915, descent: -240, lineGap: 0, unitsPerEm: 1000, averageWidth: 512 },
  "font-young-serif": { family: "Young Serif", class: "serif", ascent: 1046, descent: -366, lineGap: 0, unitsPerEm: 1000, averageWidth: 511 },
  "font-yrsa": { family: "Yrsa Variable", class: "serif", ascent: 728, descent: -272, lineGap: 218, unitsPerEm: 1000, averageWidth: 396, boldWidth: 404 },
  "font-zcool-xiaowei": { family: "ZCOOL XiaoWei", class: "serif", ascent: 880, descent: -120, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-zen-old-mincho": { family: "Zen Old Mincho", class: "serif", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-aleo": { family: "Aleo Variable", class: "serif", ascent: 905, descent: -295, lineGap: 0, unitsPerEm: 1000, averageWidth: 459, boldWidth: 475 },
  "font-arvo": { family: "Arvo", class: "serif", ascent: 1968, descent: -506, lineGap: 55, unitsPerEm: 2048, averageWidth: 1000, boldWidth: 1062 },
  "font-besley": { family: "Besley Variable", class: "serif", ascent: 2500, descent: -850, lineGap: 0, unitsPerEm: 2000, averageWidth: 1007, boldWidth: 1096, widths: { 900: 1186 } },
  "font-bevan": { family: "Bevan", class: "serif", ascent: 2366, descent: -925, lineGap: 0, unitsPerEm: 2048, averageWidth: 1151 },
  "font-biorhyme": { family: "BioRhyme Variable", class: "serif", ascent: 1127, descent: -422, lineGap: 0, unitsPerEm: 1000, averageWidth: 537, boldWidth: 540 },
  "font-bitter": { family: "Bitter Variable", class: "serif", ascent: 935, descent: -265, lineGap: 0, unitsPerEm: 1000, averageWidth: 465, boldWidth: 474 },
  "font-bree-serif": { family: "Bree Serif", class: "serif", ascent: 1077, descent: -281, lineGap: 0, unitsPerEm: 1000, averageWidth: 450 },
  "font-crete-round": { family: "Crete Round", class: "serif", ascent: 990, descent: -286, lineGap: 0, unitsPerEm: 1000, averageWidth: 448 },
  "font-hepta-slab": { family: "Hepta Slab Variable", class: "serif", ascent: 1976, descent: -526, lineGap: 0, unitsPerEm: 2000, averageWidth: 1102, boldWidth: 1145, widths: { 900: 1218 } },
  "font-josefin-slab": { family: "Josefin Slab Variable", class: "serif", ascent: 750, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 425, boldWidth: 440 },
  "font-montagu-slab": { family: "Montagu Slab Variable", class: "serif", ascent: 982, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 494, boldWidth: 526 },
  "font-patua-one": { family: "Patua One", class: "serif", ascent: 972, descent: -247, lineGap: 0, unitsPerEm: 1000, averageWidth: 443 },
  "font-podkova": { family: "Podkova Variable", class: "serif", ascent: 859, descent: -249, lineGap: 0, unitsPerEm: 1000, averageWidth: 452, boldWidth: 478 },
  "font-roboto-slab": { family: "Roboto Slab Variable", class: "serif", ascent: 2146, descent: -555, lineGap: 0, unitsPerEm: 2048, averageWidth: 972, boldWidth: 984 },
  "font-rokkitt": { family: "Rokkitt Variable", class: "serif", ascent: 817, descent: -320, lineGap: 0, unitsPerEm: 1000, averageWidth: 423, boldWidth: 437 },
  "font-ultra": { family: "Ultra", class: "serif", ascent: 2066, descent: -561, lineGap: 0, unitsPerEm: 2048, averageWidth: 1295 },
  "font-zilla-slab": { family: "Zilla Slab", class: "serif", ascent: 944, descent: -256, lineGap: 0, unitsPerEm: 1000, averageWidth: 434, boldWidth: 443 },
  "font-anonymous-pro": { family: "Anonymous Pro", class: "mono", ascent: 1675, descent: -373, lineGap: 0, unitsPerEm: 2048, averageWidth: 1118, boldWidth: 1118 },
  "font-atkinson-hyperlegible-mono": { family: "Atkinson Hyperlegible Mono Variable", class: "mono", ascent: 984, descent: -316, lineGap: 0, unitsPerEm: 1000, averageWidth: 632, boldWidth: 632 },
  "font-azeret-mono": { family: "Azeret Mono Variable", class: "mono", ascent: 937, descent: -230, lineGap: 0, unitsPerEm: 1000, averageWidth: 650, boldWidth: 650 },
  "font-b612-mono": { family: "B612 Mono", class: "mono", ascent: 1930, descent: -500, lineGap: 0, unitsPerEm: 2000, averageWidth: 1300, boldWidth: 1300 },
  "font-cascadia-code": { family: "Cascadia Code Variable", class: "mono", ascent: 1900, descent: -480, lineGap: 0, unitsPerEm: 2048, averageWidth: 1200, boldWidth: 1200 },
  "font-chivo-mono": { family: "Chivo Mono Variable", class: "mono", ascent: 940, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-courier-prime": { family: "Courier Prime", class: "mono", ascent: 1600, descent: -700, lineGap: 0, unitsPerEm: 2048, averageWidth: 1228, boldWidth: 1228 },
  "font-cousine": { family: "Cousine", class: "mono", ascent: 1705, descent: -615, lineGap: 0, unitsPerEm: 2048, averageWidth: 1229, boldWidth: 1229 },
  "font-cutive-mono": { family: "Cutive Mono", class: "mono", ascent: 1697, descent: -558, lineGap: 0, unitsPerEm: 2048, averageWidth: 1240 },
  "font-dm-mono": { family: "DM Mono", class: "mono", ascent: 992, descent: -310, lineGap: 0, unitsPerEm: 1000, averageWidth: 600 },
  "font-fira-code": { family: "Fira Code Variable", class: "mono", ascent: 1980, descent: -644, lineGap: 0, unitsPerEm: 2000, averageWidth: 1200, boldWidth: 1200 },
  "font-fira-mono": { family: "Fira Mono", class: "mono", ascent: 935, descent: -265, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-geist-mono": { family: "Geist Mono Variable", class: "mono", ascent: 1005, descent: -295, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-google-sans-code": { family: "Google Sans Code Variable", class: "mono", ascent: 1932, descent: -572, lineGap: 0, unitsPerEm: 2000, averageWidth: 1200, boldWidth: 1200 },
  "font-ibm-plex-mono": { family: "IBM Plex Mono", class: "mono", ascent: 1025, descent: -275, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-inconsolata": { family: "Inconsolata Variable", class: "mono", ascent: 859, descent: -190, lineGap: 0, unitsPerEm: 1000, averageWidth: 500, boldWidth: 500 },
  "font-intel-one-mono": { family: "Intel One Mono Variable", class: "mono", ascent: 1090, descent: -290, lineGap: 0, unitsPerEm: 1000, averageWidth: 614, boldWidth: 614 },
  "font-jetbrains-mono": { family: "JetBrains Mono Variable", class: "mono", ascent: 1020, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-kode-mono": { family: "Kode Mono Variable", class: "mono", ascent: 980, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-lilex": { family: "Lilex Variable", class: "mono", ascent: 999, descent: -301, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-m-plus-1-code": { family: "M PLUS 1 Code Variable", class: "mono", ascent: 1000, descent: -235, lineGap: 0, unitsPerEm: 1000, averageWidth: 500, boldWidth: 500 },
  "font-major-mono-display": { family: "Major Mono Display", class: "mono", ascent: 900, descent: -100, lineGap: 0, unitsPerEm: 1000, averageWidth: 740 },
  "font-martian-mono": { family: "Martian Mono Variable", class: "mono", ascent: 1000, descent: -200, lineGap: 0, unitsPerEm: 1000, averageWidth: 700, boldWidth: 700 },
  "font-nanum-gothic-coding": { family: "Nanum Gothic Coding", class: "mono", ascent: 800, descent: -200, lineGap: 0, unitsPerEm: 1000, averageWidth: 500, boldWidth: 500 },
  "font-noto-sans-mono": { family: "Noto Sans Mono Variable", class: "mono", ascent: 1069, descent: -293, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-overpass-mono": { family: "Overpass Mono Variable", class: "mono", ascent: 1766, descent: -766, lineGap: 0, unitsPerEm: 2000, averageWidth: 1232, boldWidth: 1232 },
  "font-pt-mono": { family: "PT Mono", class: "mono", ascent: 885, descent: -235, lineGap: 0, unitsPerEm: 1000, averageWidth: 600 },
  "font-red-hat-mono": { family: "Red Hat Mono Variable", class: "mono", ascent: 1018, descent: -305, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-reddit-mono": { family: "Reddit Mono Variable", class: "mono", ascent: 2068, descent: -592, lineGap: 0, unitsPerEm: 2048, averageWidth: 1152, boldWidth: 1152 },
  "font-roboto-mono": { family: "Roboto Mono Variable", class: "mono", ascent: 2146, descent: -555, lineGap: 0, unitsPerEm: 2048, averageWidth: 1229, boldWidth: 1229 },
  "font-share-tech-mono": { family: "Share Tech Mono", class: "mono", ascent: 885, descent: -242, lineGap: 0, unitsPerEm: 1000, averageWidth: 540 },
  "font-sometype-mono": { family: "Sometype Mono Variable", class: "mono", ascent: 925, descent: -275, lineGap: 0, unitsPerEm: 1000, averageWidth: 580, boldWidth: 580 },
  "font-source-code-pro": { family: "Source Code Pro Variable", class: "mono", ascent: 984, descent: -273, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-space-mono": { family: "Space Mono", class: "mono", ascent: 1120, descent: -361, lineGap: 0, unitsPerEm: 1000, averageWidth: 612, boldWidth: 612 },
  "font-spline-sans-mono": { family: "Spline Sans Mono Variable", class: "mono", ascent: 1927, descent: -473, lineGap: 0, unitsPerEm: 2000, averageWidth: 1200, boldWidth: 1200 },
  "font-ubuntu-sans-mono": { family: "Ubuntu Sans Mono Variable", class: "mono", ascent: 940, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 560, boldWidth: 560 },
  "font-victor-mono": { family: "Victor Mono Variable", class: "mono", ascent: 1100, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-xanh-mono": { family: "Xanh Mono", class: "mono", ascent: 970, descent: -220, lineGap: 0, unitsPerEm: 1000, averageWidth: 500 },
  "font-adlam-display": { family: "ADLaM Display", class: "sans", ascent: 2140, descent: -532, lineGap: 0, unitsPerEm: 2048 },
  "font-abril-fatface": { family: "Abril Fatface", class: "serif", ascent: 1058, descent: -291, lineGap: 0, unitsPerEm: 1000, averageWidth: 461 },
  "font-alfa-slab-one": { family: "Alfa Slab One", class: "serif", ascent: 1036, descent: -333, lineGap: 0, unitsPerEm: 1000, averageWidth: 538 },
  "font-allerta-stencil": { family: "Allerta Stencil", class: "sans", ascent: 1057, descent: -252, lineGap: 0, unitsPerEm: 1024, averageWidth: 519 },
  "font-anton": { family: "Anton", class: "sans", ascent: 2409, descent: -674, lineGap: 0, unitsPerEm: 2048, averageWidth: 828 },
  "font-aref-ruqaa": { family: "Aref Ruqaa", class: "serif", ascent: 1221, descent: -244, lineGap: 98, unitsPerEm: 1000 },
  "font-arima": { family: "Arima Variable", class: "sans", ascent: 1073, descent: -560, lineGap: 0, unitsPerEm: 1000 },
  "font-atma": { family: "Atma", class: "sans", ascent: 1101, descent: -518, lineGap: 0, unitsPerEm: 1000 },
  "font-audiowide": { family: "Audiowide", class: "sans", ascent: 2027, descent: -584, lineGap: 0, unitsPerEm: 2048, averageWidth: 1157 },
  "font-baloo-2": { family: "Baloo 2 Variable", class: "sans", ascent: 1078, descent: -524, lineGap: 0, unitsPerEm: 1000 },
  "font-baloo-bhaina-2": { family: "Baloo Bhaina 2 Variable", class: "sans", ascent: 1185, descent: -827, lineGap: 0, unitsPerEm: 1000 },
  "font-baloo-da-2": { family: "Baloo Da 2 Variable", class: "sans", ascent: 1095, descent: -589, lineGap: 0, unitsPerEm: 1000 },
  "font-baloo-tamma-2": { family: "Baloo Tamma 2 Variable", class: "sans", ascent: 1078, descent: -673, lineGap: 0, unitsPerEm: 1000 },
  "font-bangers": { family: "Bangers", class: "sans", ascent: 883, descent: -181, lineGap: 0, unitsPerEm: 1000, averageWidth: 367 },
  "font-bebas-neue": { family: "Bebas Neue", class: "sans", ascent: 900, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 342 },
  "font-berkshire-swash": { family: "Berkshire Swash", class: "serif", ascent: 2007, descent: -537, lineGap: 0, unitsPerEm: 2048, averageWidth: 870 },
  "font-big-shoulders": { family: "Big Shoulders Variable", class: "sans", ascent: 1971, descent: -429, lineGap: 0, unitsPerEm: 2000, averageWidth: 673, boldWidth: 785 },
  "font-black-han-sans": { family: "Black Han Sans", class: "sans", ascent: 790, descent: -210, lineGap: 250, unitsPerEm: 1000, standIn: false },
  "font-black-ops-one": { family: "Black Ops One", class: "sans", ascent: 1871, descent: -689, lineGap: 0, unitsPerEm: 2048, averageWidth: 1125 },
  "font-bubblegum-sans": { family: "Bubblegum Sans", class: "sans", ascent: 852, descent: -311, lineGap: 0, unitsPerEm: 1000, averageWidth: 370 },
  "font-bungee": { family: "Bungee", class: "sans", ascent: 1020, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 618 },
  "font-calistoga": { family: "Calistoga", class: "serif", ascent: 1000, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 455 },
  "font-caprasimo": { family: "Caprasimo", class: "serif", ascent: 1880, descent: -469, lineGap: 0, unitsPerEm: 2048, averageWidth: 1053 },
  "font-chewy": { family: "Chewy", class: "sans", ascent: 1003, descent: -310, lineGap: 25, unitsPerEm: 1024, averageWidth: 406 },
  "font-cinzel": { family: "Cinzel Variable", class: "serif", ascent: 976, descent: -372, lineGap: 0, unitsPerEm: 1000, averageWidth: 556, boldWidth: 567 },
  "font-cinzel-decorative": { family: "Cinzel Decorative", class: "serif", ascent: 976, descent: -372, lineGap: 0, unitsPerEm: 1000, averageWidth: 589, boldWidth: 626 },
  "font-climate-crisis": { family: "Climate Crisis", class: "sans", ascent: 1070, descent: -260, lineGap: 0, unitsPerEm: 1000, averageWidth: 705 },
  "font-codystar": { family: "Codystar", class: "sans", ascent: 953, descent: -255, lineGap: 0, unitsPerEm: 1024, averageWidth: 613 },
  "font-comfortaa": { family: "Comfortaa Variable", class: "sans", ascent: 881, descent: -234, lineGap: 0, unitsPerEm: 1000, averageWidth: 524, boldWidth: 528 },
  "font-creepster": { family: "Creepster", class: "sans", ascent: 974, descent: -223, lineGap: 0, unitsPerEm: 1024, averageWidth: 410 },
  "font-dela-gothic-one": { family: "Dela Gothic One", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-do-hyeon": { family: "Do Hyeon", class: "sans", ascent: 800, descent: -200, lineGap: 250, unitsPerEm: 1000, standIn: false },
  "font-dongle": { family: "Dongle", class: "sans", ascent: 850, descent: -598, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-dotgothic16": { family: "DotGothic16", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-doto": { family: "Doto Variable", class: "sans", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 600 },
  "font-dynapuff": { family: "DynaPuff Variable", class: "sans", ascent: 965, descent: -235, lineGap: 0, unitsPerEm: 1000, averageWidth: 506, boldWidth: 517 },
  "font-flow-circular": { family: "Flow Circular", class: "sans", ascent: 1000, descent: -200, lineGap: 0, unitsPerEm: 1000, averageWidth: 494 },
  "font-fredoka": { family: "Fredoka Variable", class: "sans", ascent: 974, descent: -236, lineGap: 0, unitsPerEm: 1000, averageWidth: 454, boldWidth: 456 },
  "font-funnel-display": { family: "Funnel Display Variable", class: "sans", ascent: 1200, descent: -300, lineGap: 0, unitsPerEm: 1200, averageWidth: 570, boldWidth: 585 },
  "font-galada": { family: "Galada", class: "sans", ascent: 1035, descent: -592, lineGap: 0, unitsPerEm: 1000 },
  "font-gluten": { family: "Gluten Variable", class: "sans", ascent: 1290, descent: -475, lineGap: 0, unitsPerEm: 2000, averageWidth: 1017, boldWidth: 1142, widths: { 900: 1225 } },
  "font-grenze-gotisch": { family: "Grenze Gotisch Variable", class: "serif", ascent: 1100, descent: -380, lineGap: 0, unitsPerEm: 1000, averageWidth: 354, boldWidth: 377 },
  "font-handjet": { family: "Handjet Variable", class: "sans", ascent: 7200, descent: -1920, lineGap: 0, unitsPerEm: 8160, averageWidth: 2704, boldWidth: 2704 },
  "font-honk": { family: "Honk", class: "sans", ascent: 1800, descent: -640, lineGap: 0, unitsPerEm: 2000, averageWidth: 876 },
  "font-imbue": { family: "Imbue Variable", class: "serif", ascent: 1900, descent: -500, lineGap: 0, unitsPerEm: 2000, averageWidth: 580, boldWidth: 681, widths: { 300: 547, 500: 614, 900: 748 } },
  "font-italiana": { family: "Italiana", class: "serif", ascent: 928, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 433 },
  "font-jacquard-24": { family: "Jacquard 24", class: "serif", ascent: 1020, descent: -270, lineGap: 0, unitsPerEm: 1290, averageWidth: 454 },
  "font-jersey-10": { family: "Jersey 10", class: "sans", ascent: 1125, descent: -375, lineGap: 0, unitsPerEm: 1400, averageWidth: 494 },
  "font-jua": { family: "Jua", class: "sans", ascent: 800, descent: -200, lineGap: 250, unitsPerEm: 1000, standIn: false },
  "font-kalnia": { family: "Kalnia Variable", class: "serif", ascent: 1045, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 523, boldWidth: 562 },
  "font-karantina": { family: "Karantina", class: "sans", ascent: 859, descent: -153, lineGap: 0, unitsPerEm: 1000 },
  "font-kavivanar": { family: "Kavivanar", class: "sans", ascent: 1065, descent: -417, lineGap: 0, unitsPerEm: 1000 },
  "font-koulen": { family: "Koulen", class: "sans", ascent: 2500, descent: -1200, lineGap: 0, unitsPerEm: 2048 },
  "font-lalezar": { family: "Lalezar", class: "sans", ascent: 979, descent: -588, lineGap: 0, unitsPerEm: 1000 },
  "font-lilita-one": { family: "Lilita One", class: "sans", ascent: 923, descent: -220, lineGap: 0, unitsPerEm: 1000, averageWidth: 428 },
  "font-limelight": { family: "Limelight", class: "serif", ascent: 1864, descent: -629, lineGap: 0, unitsPerEm: 2048, averageWidth: 1096 },
  "font-luckiest-guy": { family: "Luckiest Guy", class: "sans", ascent: 1440, descent: -608, lineGap: 0, unitsPerEm: 2048, averageWidth: 1040 },
  "font-marhey": { family: "Marhey Variable", class: "sans", ascent: 1100, descent: -640, lineGap: 0, unitsPerEm: 1000 },
  "font-metal-mania": { family: "Metal Mania", class: "sans", ascent: 965, descent: -303, lineGap: 0, unitsPerEm: 1024, averageWidth: 399 },
  "font-michroma": { family: "Michroma", class: "sans", ascent: 2368, descent: -544, lineGap: 0, unitsPerEm: 2048, averageWidth: 1293 },
  "font-micro-5": { family: "Micro 5", class: "sans", ascent: 1190, descent: -460, lineGap: 0, unitsPerEm: 1650, averageWidth: 530 },
  "font-modak": { family: "Modak", class: "sans", ascent: 2035, descent: -1049, lineGap: 0, unitsPerEm: 2048 },
  "font-mogra": { family: "Mogra", class: "sans", ascent: 750, descent: -250, lineGap: 200, unitsPerEm: 1000 },
  "font-monoton": { family: "Monoton", class: "sans", ascent: 2366, descent: -822, lineGap: 0, unitsPerEm: 2048, averageWidth: 1273 },
  "font-moul": { family: "Moul", class: "sans", ascent: 2500, descent: -1200, lineGap: 0, unitsPerEm: 2048 },
  "font-mountains-of-christmas": { family: "Mountains of Christmas", class: "serif", ascent: 1066, descent: -354, lineGap: 0, unitsPerEm: 1024, averageWidth: 366, boldWidth: 385 },
  "font-museomoderno": { family: "MuseoModerno Variable", class: "sans", ascent: 1145, descent: -445, lineGap: 0, unitsPerEm: 1000, averageWidth: 488, boldWidth: 497 },
  "font-nabla": { family: "Nabla", class: "sans", ascent: 1263, descent: -380, lineGap: 0, unitsPerEm: 1000, averageWidth: 472 },
  "font-orbitron": { family: "Orbitron Variable", class: "sans", ascent: 1011, descent: -243, lineGap: 0, unitsPerEm: 1000, averageWidth: 553, boldWidth: 563 },
  "font-oswald": { family: "Oswald Variable", class: "sans", ascent: 1193, descent: -289, lineGap: 0, unitsPerEm: 1000, averageWidth: 363, boldWidth: 411, widths: { 300: 340, 500: 388 } },
  "font-oxanium": { family: "Oxanium Variable", class: "sans", ascent: 790, descent: -210, lineGap: 250, unitsPerEm: 1000, averageWidth: 463, boldWidth: 478 },
  "font-pirata-one": { family: "Pirata One", class: "serif", ascent: 1006, descent: -279, lineGap: 0, unitsPerEm: 1000, averageWidth: 351 },
  "font-pixelify-sans": { family: "Pixelify Sans Variable", class: "sans", ascent: 920, descent: -280, lineGap: 0, unitsPerEm: 1000, averageWidth: 502, boldWidth: 517 },
  "font-poiret-one": { family: "Poiret One", class: "sans", ascent: 962, descent: -208, lineGap: 0, unitsPerEm: 1000, averageWidth: 412 },
  "font-press-start-2p": { family: "Press Start 2P", class: "sans", ascent: 1000, descent: 0, lineGap: 0, unitsPerEm: 1000, averageWidth: 1000 },
  "font-ramabhadra": { family: "Ramabhadra", class: "sans", ascent: 1101, descent: -474, lineGap: 0, unitsPerEm: 830 },
  "font-redacted": { family: "Redacted", class: "sans", ascent: 800, descent: -200, lineGap: 0, unitsPerEm: 1000, averageWidth: 317 },
  "font-reem-kufi": { family: "Reem Kufi Variable", class: "sans", ascent: 1100, descent: -400, lineGap: 0, unitsPerEm: 1000 },
  "font-righteous": { family: "Righteous", class: "sans", ascent: 2017, descent: -526, lineGap: 0, unitsPerEm: 2048, averageWidth: 966 },
  "font-rocknroll-one": { family: "RocknRoll One", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-rubik-glitch": { family: "Rubik Glitch", class: "sans", ascent: 935, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 528 },
  "font-russo-one": { family: "Russo One", class: "sans", ascent: 926, descent: -279, lineGap: 0, unitsPerEm: 1000, averageWidth: 516 },
  "font-rye": { family: "Rye", class: "serif", ascent: 2020, descent: -540, lineGap: 0, unitsPerEm: 2048, averageWidth: 1081 },
  "font-saira-stencil": { family: "Saira Stencil Variable", class: "sans", ascent: 1135, descent: -439, lineGap: 0, unitsPerEm: 1000, averageWidth: 462, boldWidth: 475 },
  "font-silkscreen": { family: "Silkscreen", class: "sans", ascent: 1030, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 667, boldWidth: 773 },
  "font-six-caps": { family: "Six Caps", class: "sans", ascent: 2263, descent: -432, lineGap: 0, unitsPerEm: 2048, averageWidth: 408 },
  "font-sixtyfour": { family: "Sixtyfour", class: "sans", ascent: 896, descent: -128, lineGap: 0, unitsPerEm: 1024, averageWidth: 1024 },
  "font-sniglet": { family: "Sniglet", class: "sans", ascent: 956, descent: -289, lineGap: 0, unitsPerEm: 1000, averageWidth: 440 },
  "font-special-elite": { family: "Special Elite", class: "serif", ascent: 1440, descent: -608, lineGap: 0, unitsPerEm: 2048, averageWidth: 1070 },
  "font-special-gothic-expanded-one": { family: "Special Gothic Expanded One", class: "sans", ascent: 1005, descent: -295, lineGap: 0, unitsPerEm: 1000, averageWidth: 590 },
  "font-staatliches": { family: "Staatliches", class: "sans", ascent: 950, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 380 },
  "font-stardos-stencil": { family: "Stardos Stencil", class: "serif", ascent: 1994, descent: -831, lineGap: 0, unitsPerEm: 2048, averageWidth: 908, boldWidth: 960 },
  "font-stick-no-bills": { family: "Stick No Bills Variable", class: "sans", ascent: 940, descent: -312, lineGap: 0, unitsPerEm: 1000 },
  "font-syncopate": { family: "Syncopate", class: "sans", ascent: 1556, descent: -426, lineGap: 150, unitsPerEm: 2048, averageWidth: 1501, boldWidth: 1638 },
  "font-syne": { family: "Syne Variable", class: "sans", ascent: 925, descent: -275, lineGap: 0, unitsPerEm: 1000, averageWidth: 439, boldWidth: 548, widths: { 500: 473, 600: 508, 800: 789 } },
  "font-tektur": { family: "Tektur Variable", class: "sans", ascent: 1000, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 492, boldWidth: 497 },
  "font-tilt-neon": { family: "Tilt Neon", class: "sans", ascent: 990, descent: -272, lineGap: 0, unitsPerEm: 1000, averageWidth: 445 },
  "font-tilt-warp": { family: "Tilt Warp", class: "sans", ascent: 990, descent: -272, lineGap: 0, unitsPerEm: 1000, averageWidth: 471 },
  "font-tiny5": { family: "Tiny5 Variable", class: "sans", ascent: 896, descent: -256, lineGap: 0, unitsPerEm: 1024, averageWidth: 438 },
  "font-titan-one": { family: "Titan One", class: "sans", ascent: 970, descent: -175, lineGap: 0, unitsPerEm: 1000, averageWidth: 544 },
  "font-unbounded": { family: "Unbounded Variable", class: "sans", ascent: 995, descent: -245, lineGap: 0, unitsPerEm: 1000, averageWidth: 600, boldWidth: 633 },
  "font-uncial-antiqua": { family: "Uncial Antiqua", class: "serif", ascent: 2019, descent: -676, lineGap: 0, unitsPerEm: 2048, averageWidth: 1170 },
  "font-unifrakturmaguntia": { family: "UnifrakturMaguntia", class: "serif", ascent: 1607, descent: -513, lineGap: 0, unitsPerEm: 2048, averageWidth: 813 },
  "font-vt323": { family: "VT323", class: "sans", ascent: 800, descent: -200, lineGap: 0, unitsPerEm: 1000, averageWidth: 400 },
  "font-wallpoet": { family: "Wallpoet", class: "sans", ascent: 806, descent: -196, lineGap: 0, unitsPerEm: 1000, averageWidth: 615 },
  "font-yatra-one": { family: "Yatra One", class: "sans", ascent: 991, descent: -487, lineGap: 0, unitsPerEm: 1000 },
  "font-zcool-kuaile": { family: "ZCOOL KuaiLe", class: "sans", ascent: 880, descent: -120, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-zcool-qingke-huangyou": { family: "ZCOOL QingKe HuangYou", class: "sans", ascent: 880, descent: -120, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-alex-brush": { family: "Alex Brush", class: "sans", ascent: 825, descent: -425, lineGap: 0, unitsPerEm: 1000, averageWidth: 341 },
  "font-allura": { family: "Allura", class: "sans", ascent: 800, descent: -450, lineGap: 0, unitsPerEm: 1000, averageWidth: 338 },
  "font-amatic-sc": { family: "Amatic SC", class: "sans", ascent: 1016, descent: -245, lineGap: 0, unitsPerEm: 1000, averageWidth: 287, boldWidth: 293 },
  "font-architects-daughter": { family: "Architects Daughter", class: "sans", ascent: 1010, descent: -413, lineGap: 0, unitsPerEm: 1024, averageWidth: 484 },
  "font-bad-script": { family: "Bad Script", class: "sans", ascent: 2710, descent: -1327, lineGap: 0, unitsPerEm: 2048, averageWidth: 743 },
  "font-ballet": { family: "Ballet", class: "sans", ascent: 1130, descent: -770, lineGap: 0, unitsPerEm: 1000, averageWidth: 323 },
  "font-balsamiq-sans": { family: "Balsamiq Sans", class: "sans", ascent: 900, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 453, boldWidth: 460 },
  "font-cabin-sketch": { family: "Cabin Sketch", class: "sans", ascent: 873, descent: -298, lineGap: 0, unitsPerEm: 1000, averageWidth: 440, boldWidth: 440 },
  "font-caveat": { family: "Caveat Variable", class: "sans", ascent: 960, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 343, boldWidth: 349 },
  "font-charm": { family: "Charm", class: "sans", ascent: 1115, descent: -434, lineGap: 0, unitsPerEm: 1000 },
  "font-chilanka": { family: "Chilanka", class: "sans", ascent: 1500, descent: -750, lineGap: 0, unitsPerEm: 2048 },
  "font-comic-neue": { family: "Comic Neue", class: "sans", ascent: 900, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 433, boldWidth: 439 },
  "font-cookie": { family: "Cookie", class: "sans", ascent: 789, descent: -320, lineGap: 0, unitsPerEm: 1000, averageWidth: 296 },
  "font-courgette": { family: "Courgette", class: "sans", ascent: 2000, descent: -560, lineGap: 0, unitsPerEm: 2048, averageWidth: 920 },
  "font-covered-by-your-grace": { family: "Covered By Your Grace", class: "sans", ascent: 995, descent: -384, lineGap: 0, unitsPerEm: 1024, averageWidth: 380 },
  "font-dancing-script": { family: "Dancing Script Variable", class: "sans", ascent: 920, descent: -280, lineGap: 0, unitsPerEm: 1000, averageWidth: 363, boldWidth: 373 },
  "font-gaegu": { family: "Gaegu", class: "sans", ascent: 760, descent: -240, lineGap: 250, unitsPerEm: 1000, standIn: false },
  "font-gloria-hallelujah": { family: "Gloria Hallelujah", class: "sans", ascent: 1439, descent: -591, lineGap: 0, unitsPerEm: 1024, averageWidth: 517 },
  "font-gochi-hand": { family: "Gochi Hand", class: "sans", ascent: 1579, descent: -835, lineGap: 0, unitsPerEm: 2048, averageWidth: 857 },
  "font-great-vibes": { family: "Great Vibes", class: "sans", ascent: 851, descent: -401, lineGap: 0, unitsPerEm: 1000, averageWidth: 304 },
  "font-hachi-maru-pop": { family: "Hachi Maru Pop", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-homemade-apple": { family: "Homemade Apple", class: "sans", ascent: 1327, descent: -866, lineGap: 18, unitsPerEm: 1024, averageWidth: 567 },
  "font-indie-flower": { family: "Indie Flower", class: "sans", ascent: 994, descent: -500, lineGap: 0, unitsPerEm: 1024, averageWidth: 421 },
  "font-itim": { family: "Itim", class: "sans", ascent: 950, descent: -250, lineGap: 0, unitsPerEm: 1000 },
  "font-kalam": { family: "Kalam", class: "sans", ascent: 1063, descent: -531, lineGap: 0, unitsPerEm: 1000, averageWidth: 435, boldWidth: 458 },
  "font-kaushan-script": { family: "Kaushan Script", class: "sans", ascent: 1084, descent: -367, lineGap: 0, unitsPerEm: 1000, averageWidth: 401 },
  "font-klee-one": { family: "Klee One", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-lxgw-wenkai-tc": { family: "LXGW WenKai TC", class: "sans", ascent: 1032, descent: -285, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-lobster": { family: "Lobster", class: "sans", ascent: 1000, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 392 },
  "font-long-cang": { family: "Long Cang", class: "sans", ascent: 880, descent: -120, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-ma-shan-zheng": { family: "Ma Shan Zheng", class: "sans", ascent: 880, descent: -120, lineGap: 0, unitsPerEm: 1000, standIn: false },
  "font-mali": { family: "Mali", class: "sans", ascent: 1050, descent: -250, lineGap: 0, unitsPerEm: 1000 },
  "font-marck-script": { family: "Marck Script", class: "sans", ascent: 864, descent: -385, lineGap: 0, unitsPerEm: 1000, averageWidth: 414 },
  "font-merienda": { family: "Merienda Variable", class: "sans", ascent: 1102, descent: -342, lineGap: 0, unitsPerEm: 1000, averageWidth: 503, boldWidth: 504 },
  "font-mr-dafoe": { family: "Mr Dafoe", class: "sans", ascent: 981, descent: -416, lineGap: 0, unitsPerEm: 1000, averageWidth: 361 },
  "font-nanum-pen-script": { family: "Nanum Pen Script", class: "sans", ascent: 800, descent: -200, lineGap: 250, unitsPerEm: 1000, standIn: false },
  "font-neucha": { family: "Neucha", class: "sans", ascent: 787, descent: -292, lineGap: 49, unitsPerEm: 1024, averageWidth: 379 },
  "font-oleo-script": { family: "Oleo Script", class: "sans", ascent: 1004, descent: -379, lineGap: 0, unitsPerEm: 1000, averageWidth: 383, boldWidth: 415 },
  "font-pacifico": { family: "Pacifico", class: "sans", ascent: 1303, descent: -453, lineGap: 0, unitsPerEm: 1000, averageWidth: 423 },
  "font-parisienne": { family: "Parisienne", class: "sans", ascent: 1875, descent: -915, lineGap: 0, unitsPerEm: 2048, averageWidth: 769 },
  "font-patrick-hand": { family: "Patrick Hand", class: "sans", ascent: 1042, descent: -312, lineGap: 0, unitsPerEm: 1000, averageWidth: 363 },
  "font-permanent-marker": { family: "Permanent Marker", class: "sans", ascent: 1136, descent: -325, lineGap: 31, unitsPerEm: 1024, averageWidth: 519 },
  "font-pinyon-script": { family: "Pinyon Script", class: "sans", ascent: 1768, descent: -787, lineGap: 0, unitsPerEm: 2048, averageWidth: 731 },
  "font-playball": { family: "Playball", class: "sans", ascent: 950, descent: -300, lineGap: 0, unitsPerEm: 1000, averageWidth: 382 },
  "font-playpen-sans": { family: "Playpen Sans Variable", class: "sans", ascent: 1170, descent: -340, lineGap: 0, unitsPerEm: 1000, averageWidth: 491, boldWidth: 517 },
  "font-playwrite-de-grund": { family: "Playwrite DE Grund Variable", class: "sans", ascent: 1330, descent: -421, lineGap: 0, unitsPerEm: 1000, averageWidth: 502 },
  "font-playwrite-fr-trad": { family: "Playwrite FR Trad Variable", class: "sans", ascent: 1927, descent: -925, lineGap: 0, unitsPerEm: 1000, averageWidth: 545 },
  "font-playwrite-gb-s": { family: "Playwrite GB S Variable", class: "sans", ascent: 1275, descent: -375, lineGap: 0, unitsPerEm: 1000, averageWidth: 502 },
  "font-playwrite-us-modern": { family: "Playwrite US Modern Variable", class: "sans", ascent: 1352, descent: -440, lineGap: 0, unitsPerEm: 1000, averageWidth: 511 },
  "font-reenie-beanie": { family: "Reenie Beanie", class: "sans", ascent: 750, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 350 },
  "font-rock-salt": { family: "Rock Salt", class: "sans", ascent: 1623, descent: -788, lineGap: 32, unitsPerEm: 1024, averageWidth: 643 },
  "font-sacramento": { family: "Sacramento", class: "sans", ascent: 1905, descent: -1084, lineGap: 0, unitsPerEm: 2048, averageWidth: 672 },
  "font-satisfy": { family: "Satisfy", class: "sans", ascent: 957, descent: -501, lineGap: 17, unitsPerEm: 1024, averageWidth: 389 },
  "font-shadows-into-light": { family: "Shadows Into Light", class: "sans", ascent: 1203, descent: -442, lineGap: 0, unitsPerEm: 1024, averageWidth: 386 },
  "font-shantell-sans": { family: "Shantell Sans Variable", class: "sans", ascent: 1020, descent: -320, lineGap: 0, unitsPerEm: 1000, averageWidth: 505, boldWidth: 542 },
  "font-tangerine": { family: "Tangerine", class: "sans", ascent: 750, descent: -250, lineGap: 0, unitsPerEm: 1000, averageWidth: 237, boldWidth: 259 },
  "font-yellowtail": { family: "Yellowtail", class: "sans", ascent: 1990, descent: -617, lineGap: 184, unitsPerEm: 2048, averageWidth: 691 },
  "font-yusei-magic": { family: "Yusei Magic", class: "sans", ascent: 1160, descent: -288, lineGap: 0, unitsPerEm: 1000, standIn: false },
};
