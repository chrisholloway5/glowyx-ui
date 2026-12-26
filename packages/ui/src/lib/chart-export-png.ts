import { exportImage } from "./image-export.js";

/** How long a font may take, in ms. The picture is then made with the next font of the list. */
const PATIENCE = 4000;

/** All `@font-face` rules a script may read, with the address that their files are counted from. */
function facesOf(sheet: CSSStyleSheet, page: string): { rule: CSSFontFaceRule; base: string }[] {
  const base = sheet.href ?? page;
  const collect = (rules: CSSRuleList): { rule: CSSFontFaceRule; base: string }[] =>
    [...rules].flatMap((rule) => {
      if (rule instanceof CSSFontFaceRule) return [{ rule, base }];
      if (rule instanceof CSSImportRule)
        return rule.styleSheet ? facesOf(rule.styleSheet, page) : [];
      return "cssRules" in rule ? collect(rule.cssRules as CSSRuleList) : [];
    });
  try {
    return collect(sheet.cssRules);
  } catch {
    // The stylesheet of another site.
    return [];
  }
}

const plain = (family: string) =>
  family
    .trim()
    .replace(/^["']|["']$/g, "")
    .toLowerCase();

/** Whether a `unicode-range` has one of the letters. */
function covers(range: string, letters: ReadonlySet<number>): boolean {
  if (!range) return true;
  return range.split(",").some((part) => {
    const [from = "", to] = part.trim().replace(/^u\+/i, "").split("-");
    const low = Number.parseInt(from.replaceAll("?", "0"), 16);
    const high = Number.parseInt(to ?? from.replaceAll("?", "f"), 16);
    for (const letter of letters) if (letter >= low && letter <= high) return true;
    return false;
  });
}

async function dataUrl(url: string, signal: AbortSignal): Promise<string> {
  const answer = await fetch(url, { signal });
  if (!answer.ok) throw new Error(`Glowyx UI: ${url} answers ${answer.status}.`);
  const blob = await answer.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * The web fonts that a picture uses, as rules that hold the files themselves: an SVG drawn as a picture sees none of the
 * page's. One that can't be read, from another site for instance, is left out.
 */
async function fontRules(svg: string): Promise<string> {
  const families = new Set(
    [...svg.matchAll(/ font-family="([^"]*)"/g)].flatMap(([, list = ""]) =>
      list.replaceAll("&quot;", '"').split(",").map(plain),
    ),
  );
  // What the browser hasn't loaded, nobody has seen on the page.
  const used = new Set(
    [...document.fonts]
      .filter(({ status, family }) => status === "loaded" && families.has(plain(family)))
      .map(({ family, weight, style }) => `${plain(family)} ${weight} ${style}`),
  );
  if (used.size === 0) return "";
  const letters = new Set([...svg].map((letter) => letter.codePointAt(0) as number));
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE);
  const sheets = [...document.styleSheets, ...(document.adoptedStyleSheets ?? [])];
  const rules = await Promise.all(
    sheets
      .flatMap((sheet) => facesOf(sheet, document.baseURI))
      .map(async ({ rule: { style }, base }) => {
        const get = (name: string) => style.getPropertyValue(name).trim();
        const [family, weight, slant] = [get("font-family"), get("font-weight"), get("font-style")];
        const url = /url\(\s*["']?([^"')]+)["']?\s*\)/.exec(get("src"))?.[1];
        const known = [weight || "normal", weight === "400" ? "normal" : weight].some((heavy) =>
          used.has(`${plain(family)} ${heavy} ${slant || "normal"}`),
        );
        const range = get("unicode-range");
        if (!url || !known || !covers(range, letters)) return "";
        try {
          const file = await dataUrl(new URL(url, base).href, stop.signal);
          return `@font-face{font-family:${family};font-weight:${weight || "normal"};font-style:${slant || "normal"};${range ? `unicode-range:${range};` : ""}src:url(${file})}`;
        } catch {
          return "";
        }
      }),
  );
  clearTimeout(timer);
  return rules.join("");
}

/** The text of an SVG file as a PNG, as many pixels wide and high as the file says it is. */
export async function svgToPng(svg: string): Promise<Blob> {
  const fonts = await fontRules(svg);
  const whole = fonts ? svg.replace("<defs>", () => `<defs><style>${fonts}</style>`) : svg;
  return exportImage(new Blob([whole], { type: "image/svg+xml" }), { type: "image/png" });
}
