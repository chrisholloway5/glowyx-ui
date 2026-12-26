/** Finds and loads the fonts of the kit. Families name their styles as they like: "Semi Bold", "SemiBold". */
import type { Figma, FontName } from "./api.ts";
import type { KitHead, KitRun } from "./kit.ts";

const weights: readonly (readonly [string, number])[] = [
  ["thin", 100],
  ["hairline", 100],
  ["extralight", 200],
  ["ultralight", 200],
  ["light", 300],
  ["regular", 400],
  ["normal", 400],
  ["book", 400],
  ["medium", 500],
  ["semibold", 600],
  ["demibold", 600],
  ["bold", 700],
  ["extrabold", 800],
  ["ultrabold", 800],
  ["black", 900],
  ["heavy", 900],
];

/** The weight and the slant that a style's name says, or nothing for one such as "Condensed Bold". */
export function styleOf(name: string): { weight: number; italic: boolean } | undefined {
  const plain = name.toLowerCase().replace(/[\s-]/g, "");
  const italic = /(italic|oblique)$/.test(plain);
  const word = plain.replace(/(italic|oblique)$/, "");
  const weight = word === "" ? 400 : weights.find(([known]) => known === word)?.[1];
  return weight === undefined ? undefined : { weight, italic };
}

type Look = Pick<KitRun, "family" | "weight"> & { italic?: boolean };

export class Fonts {
  readonly #figma: Figma;
  readonly #families: KitHead["fonts"];
  #known: readonly FontName[] = [];
  readonly #loaded = new Map<string, Promise<void>>();
  /** Families that aren't there, and are shown in Inter. */
  readonly missing = new Set<string>();

  constructor(figma: Figma, families: KitHead["fonts"]) {
    this.#figma = figma;
    this.#families = families;
  }

  async open(): Promise<void> {
    this.#known = (await this.#figma.listAvailableFontsAsync()).map(({ fontName }) => fontName);
    // Every new text begins with it.
    await this.#load({ family: "Inter", style: "Regular" });
  }

  #load(font: FontName): Promise<void> {
    const name = `${font.family}/${font.style}`;
    const loading = this.#loaded.get(name) ?? this.#figma.loadFontAsync(font);
    this.#loaded.set(name, loading);
    return loading;
  }

  /** Loads the font of a text that is there already. False when this computer doesn't have it. */
  async has(font: FontName): Promise<boolean> {
    const { family, style } = font;
    if (!this.#known.some((one) => one.family === family && one.style === style)) return false;
    await this.#load(font);
    return true;
  }

  /** The font that comes nearest to a look, loaded. */
  async get({ family, weight, italic = false }: Look): Promise<FontName> {
    const wanted = this.#families[family];
    const of = (name: string) =>
      this.#known.flatMap((font) => {
        const style = font.family === name ? styleOf(font.style) : undefined;
        return style ? [{ font, style }] : [];
      });
    let list = of(wanted);
    if (list.length === 0) {
      this.missing.add(wanted);
      list = of("Inter");
    }
    const off = ({ style }: (typeof list)[number]) =>
      Math.abs(style.weight - weight) + (style.italic === italic ? 0 : 1000);
    const [best] = [...list].sort((a, b) => off(a) - off(b));
    const font = best?.font ?? { family: "Inter", style: "Regular" };
    await this.#load(font);
    return font;
  }
}
