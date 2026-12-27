/**
 * Loads fonts through the browser's own list of them, each file once for the whole page. useWebFont says
 * in React how far it is. Kept free of "use client" so any module can import it; it only works in a
 * browser.
 */

/** A font to load. An entry of Font List or of System Fonts is one, and so is `{ family: "Acme Sans" }`. */
export interface WebFont {
  /** Its name in CSS. */
  family: string;
  id?: string | undefined;
  /** Decides what stands in for it. */
  class?: "sans" | "serif" | "slab" | "mono" | "display" | "handwriting" | undefined;
  /** What it can write. */
  scripts?: readonly string[] | undefined;
  /** Whether one file has all its weights: it is then asked for once. */
  variable?: boolean | undefined;
  /** The weights it has. One that it lacks isn't asked for, but the nearest of these. */
  weights?: readonly number[] | undefined;
  /** `false` when it has no italics: they aren't asked for either. */
  italic?: boolean | undefined;
  axes?: readonly { tag: string; min: number; max: number }[] | undefined;
  /** The npm package with its files. */
  package?: string | undefined;
  /** `"system"` for fonts that devices have, with their `stack` for CSS. Nothing is loaded. */
  source?: "system" | undefined;
  stack?: string | undefined;
}

/** One file that is needed, with everything else that is known of the font. */
export interface WebFontRequest extends Omit<WebFont, "italic"> {
  weight: number;
  italic: boolean;
  /** The only letters that are needed, for a source that can cut a font down. */
  text?: string | undefined;
}

/**
 * Says where a font is: the address of its file (woff2, woff, ttf, otf), or of a stylesheet that has it.
 * What begins with `url(` or `local(` is taken as the `src` of an `@font-face` rule. Nothing means that
 * you don't have it.
 */
export type WebFontSource = (
  font: WebFontRequest,
) => string | null | undefined | Promise<string | null | undefined>;

export interface LoadWebFontOptions {
  /** Where the font is. Without it, only a font that the page or the device has can be used. */
  source?: WebFontSource | undefined;
  /** Default `[400]`. */
  weights?: readonly number[] | undefined;
  /** Default `false`. */
  italic?: boolean | undefined;
  /** The only letters that are needed. */
  text?: string | undefined;
  /** The fonts to use until it is there, as in CSS. Default: the system's own of the same class. */
  fallback?: string | undefined;
}

/** One file, and what is known of it under `key`. */
export interface Face {
  key: string;
  request: WebFontRequest;
  /** What the file has, for the rule: `"400"`, or `"100 900"` for a variable font. */
  range: string;
}

export interface KnownFace {
  status: "loading" | "ready" | "error";
  /** The font's name on this page. */
  name: string;
  /** Whether there was a source to ask. */
  hadSource: boolean;
  done: Promise<string>;
}

// All of these are the page's: a font that is there is there for everybody.
const known = new Map<string, KnownFace>();
const files = new Map<string, Promise<void>>();
const ours = new WeakSet<FontFace>();
/** Called whenever a font has come nearer. */
export const listeners = new Set<() => void>();
const waiting: (() => void)[] = [];
let running = 0;

const generic = {
  sans: "ui-sans-serif, system-ui, sans-serif",
  serif: "ui-serif, Georgia, serif",
  mono: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
};

export const quoted = (name: string) => JSON.stringify(name);
export const asFont = (font: string | WebFont): WebFont =>
  typeof font === "string" ? { family: font } : font;

export function fallbackOf(font: WebFont, own: string | undefined): string {
  if (own) return own;
  const kind = font.class === "slab" ? "serif" : font.class;
  return generic[kind === "serif" || kind === "mono" ? kind : "sans"];
}

/** The weight that a font has instead of one that it lacks. */
export const nearestWeight = ({ weights = [] }: WebFont, weight: number) =>
  weights.reduce(
    (a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a),
    weights[0] ?? weight,
  );

/** The files that a font needs, each once. */
export function facesOf(font: WebFont, options: LoadWebFontOptions): Face[] {
  const has = [...(font.weights ?? [])].sort((a, b) => a - b);
  const italic = Boolean(options.italic) && font.italic !== false;
  const weights = [
    ...new Set((options.weights ?? [400]).map((weight) => nearestWeight(font, weight))),
  ];
  return (font.variable ? weights.slice(0, 1) : weights).map((weight) => ({
    key: [font.family, font.variable || weight, italic, options.text ?? ""].join("|"),
    request: { ...font, weight, italic, text: options.text },
    range: font.variable && has.length > 1 ? `${has[0]} ${has[has.length - 1]}` : `${weight}`,
  }));
}

/** What is known of a file: of the whole font, or of the letters that are asked for. */
export const look = ({ key, request }: Face) => {
  const whole = known.get(key.slice(0, key.length - (request.text?.length ?? 0)));
  return whole?.status === "ready" ? whole : known.get(key);
};

const cssFont = ({ weight, italic }: WebFontRequest, name?: string) =>
  `${italic ? "italic " : ""}${weight} 16px${name ? ` ${quoted(name)}` : ""}`;

/** The name of a font that a rule of the page has in this weight. Fontsource adds a word to variable ones. */
function nameOnPage({ request: { family, weight, italic } }: Face): string | undefined {
  const matches = (face: FontFace, name: string) => {
    const [low = 0, high = low] = face.weight
      .replace("normal", "400")
      .replace("bold", "700")
      .split(" ")
      .map(Number);
    return (
      !ours.has(face) &&
      face.family.replace(/^["']|["']$/g, "") === name &&
      low <= weight &&
      weight <= high &&
      (face.style !== "normal") === italic
    );
  };
  return [family, `${family} Variable`].find((name) =>
    [...document.fonts].some((face) => matches(face, name)),
  );
}

/** Whether the device has a font: then text in it isn't as wide as in one fallback or in the other. */
function isOnDevice(request: WebFontRequest): boolean {
  if (typeof CanvasRenderingContext2D === "undefined") return false;
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return false;
  const width = (family: string) => {
    pen.font = `${cssFont(request)} ${family}`;
    return pen.measureText("mmWil@1&").width;
  };
  return ["serif", "monospace"].some(
    (other) => width(`${quoted(request.family)}, ${other}`) !== width(other),
  );
}

/** At most four at a time, so that the pictures and the data of the page get their turn. */
async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (running < 4) running += 1;
  else await new Promise<void>((go) => waiting.push(go));
  try {
    return await work();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else running -= 1;
  }
}

/** Does the work once for an address. What failed can be tried again. */
function once(address: string, work: () => Promise<void>): Promise<void> {
  let file = files.get(address);
  if (!file) {
    file = work();
    files.set(address, file);
    file.catch(() => files.delete(address));
  }
  return file;
}

function loadStylesheet(address: string): Promise<void> {
  const { href } = new URL(address, document.baseURI);
  const there = [...document.querySelectorAll<HTMLLinkElement>("link[rel~=stylesheet]")].find(
    (link) => link.href === href,
  );
  // One that failed, or is on its way, wouldn't always tell. The browser asks for its file once all the same.
  if (there?.sheet) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      reject(new Error(`Glowyx UI: the stylesheet ${href} couldn't be loaded.`));
    };
    document.head.append(link);
  });
}

async function fetchFace({ request, range }: Face, source: WebFontSource): Promise<void> {
  const { family, italic, text } = request;
  const address = await source(request);
  if (!address) throw new Error(`Glowyx UI: the source has no address for ${quoted(family)}.`);

  const isSrc = /^(url|local)\(/.test(address);
  if (isSrc || /^(data|blob):|\.(woff2?|[ot]tf)([?#]|$)/i.test(address)) {
    const style = italic ? "italic" : "normal";
    return once([family, range, style, address].join("|"), async () => {
      const width = request.axes?.find(({ tag }) => tag === "wdth");
      const face = new FontFace(family, isSrc ? address : `url(${quoted(address)})`, {
        weight: range,
        style,
        ...(width && { stretch: `${width.min}% ${width.max}%` }),
      });
      ours.add(face);
      // It joins the page when it is there, so no text waits for it unseen.
      document.fonts.add(await face.load());
    });
  }

  await once(address, () => loadStylesheet(address));
  const faces = await document.fonts.load(cssFont(request, family), text);
  if (faces.length === 0)
    throw new Error(`Glowyx UI: the stylesheet ${address} has no font ${quoted(family)}.`);
}

/**
 * Begins to load a file, unless somebody has. What failed stays so until it is asked for with `again`, or
 * with a source when there was none.
 */
export function begin(face: Face, source: WebFontSource | undefined, again: boolean): KnownFace {
  const before = look(face);
  const canTry = again || (source && !before?.hadSource);
  if (before && !(canTry && before.status === "error")) return before;
  const { request } = face;
  const now: KnownFace = {
    status: "loading",
    name: request.family,
    hadSource: Boolean(source),
    done: Promise.resolve(""),
  };
  const settle = (status: KnownFace["status"]) => {
    now.status = status;
    for (const listener of [...listeners]) listener();
  };
  const work = async () => {
    const name = nameOnPage(face);
    if (name) {
      now.name = name;
      const font = cssFont(request, name);
      if (document.fonts.check(font, request.text)) return;
      await document.fonts.load(font, request.text);
    } else if (source) await inTurn(() => fetchFace(face, source));
    else if (!isOnDevice(request))
      throw new Error(`Glowyx UI: the page has no font ${quoted(request.family)}, and no source.`);
  };
  now.done = work().then(
    () => {
      settle("ready");
      return now.name;
    },
    (error) => {
      settle("error");
      throw error;
    },
  );
  // Who only looks at the status doesn't wait for it.
  now.done.catch(() => {});
  known.set(face.key, now);
  settle("loading");
  return now;
}

/**
 * Loads a font, or finds the one that is there, and gives the `font-family` to use. Each file is asked for
 * once, and once more after an error. Call it in a browser.
 */
export async function loadWebFont(
  font: string | WebFont,
  options: LoadWebFontOptions = {},
): Promise<string> {
  const wanted = asFont(font);
  const fallback = fallbackOf(wanted, options.fallback);
  if (wanted.source === "system") return wanted.stack ?? fallback;
  if (typeof document === "undefined" || !document.fonts)
    throw new Error("Glowyx UI: loadWebFont needs a browser. Call it in an event or an effect.");
  const all = facesOf(wanted, options).map((face) => begin(face, options.source, true).done);
  const [name = wanted.family] = await Promise.all(all);
  return `${quoted(name)}, ${fallback}`;
}
