/** A file of the stand-in: its pages, variables, styles, fonts and pictures, and what its plan allows. */
import type {
  Effect,
  FontName,
  Paint,
  VariableAlias,
  VectorPath,
} from "../../../apps/figma/src/api.ts";
import { parsePath } from "../../icons/geometry.ts";
import { boundsOf } from "../shapes.ts";
import type { StandInPage, StandInText } from "./nodes.ts";
import { Refused } from "./rules.ts";
import type {
  StandInCollection,
  StandInEffectStyle,
  StandInTextStyle,
  StandInVariable,
} from "./variables.ts";

/** What a team pays for. */
export interface Plan {
  name: string;
  modes: number;
  pages: number;
}
export const plans = {
  starter: { name: "Starter", modes: 1, pages: 3 },
  professional: { name: "Professional", modes: 10, pages: Number.POSITIVE_INFINITY },
} as const satisfies Record<string, Plan>;

/** How large a text is. `wide` is the width it has to break at, or null. */
export type Measure = (text: StandInText, wide: number | null) => readonly [number, number];

const weights: Record<string, number> = {
  thin: 100,
  extralight: 200,
  light: 300,
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
  black: 900,
};
/** The weight and the slant in a font's name for a style: "Semi Bold Italic". */
export function weightOf(style: string): { weight: number; italic: boolean } {
  const plain = style.toLowerCase().replace(/\s/g, "");
  const italic = plain.endsWith("italic");
  return { weight: weights[plain.replace(/italic$/, "") || "regular"] ?? 400, italic };
}

const upright = (names: string) => names.split(", ");
const slanted = (names: string) => [
  ...upright(names),
  ...upright(names).map((name) => (name === "Regular" ? "Italic" : `${name} Italic`)),
];
/** Written as differently as families do it in Figma. */
export const standInFonts: FontName[] = Object.entries({
  Inter: slanted("Thin, Extra Light, Light, Regular, Medium, Semi Bold, Bold, Extra Bold, Black"),
  "JetBrains Mono": slanted("Thin, ExtraLight, Light, Regular, Medium, SemiBold, Bold, ExtraBold"),
  "Source Serif 4": slanted("ExtraLight, Light, Regular, Medium, SemiBold, Bold, ExtraBold, Black"),
}).flatMap(([family, styles]) => styles.map((style) => ({ family, style })));

const nameOf = ({ family, style }: FontName) => `${family} ${style}`;

type Tied = Paint | Effect;
/** The ids of the variables that paints and effects take their colours from. */
const tiesOf = (list: readonly Tied[]): string[] =>
  list
    .flatMap((each): readonly object[] => ("gradientStops" in each ? each.gradientStops : [each]))
    .flatMap((each: { boundVariables?: { color?: VariableAlias } }) => {
      const id = each.boundVariables?.color?.id;
      return id === undefined ? [] : [id];
    });

export class Document {
  readonly plan: Plan;
  readonly fonts: readonly FontName[];
  readonly measure: Measure;
  readonly pages: StandInPage[] = [];
  readonly variables: StandInVariable[] = [];
  readonly collections: StandInCollection[] = [];
  readonly textStyles: StandInTextStyle[] = [];
  readonly effectStyles: StandInEffectStyle[] = [];
  readonly images = new Map<string, Uint8Array>();
  readonly loaded = new Set<string>();
  /** Whether a variable may be so many percent of another. Figma has that since September 2026. */
  parts = true;
  /** Whether texts know how their lines are shared out. An older Figma has no `textWrapStyle`. */
  wraps = true;
  #last = 0;

  constructor(plan: Plan, fonts: readonly FontName[], measure: Measure) {
    this.plan = plan;
    this.fonts = fonts;
    this.measure = measure;
  }

  id(kind?: string): string {
    this.#last += 1;
    return kind ? `${kind}:0:${this.#last}` : `0:${this.#last}`;
  }
  variable(id: string): StandInVariable | undefined {
    return this.variables.find((variable) => variable.id === id);
  }
  hasFont(font: FontName): boolean {
    return this.fonts.some((each) => nameOf(each) === nameOf(font));
  }
  checkFont(where: string, font: FontName): void {
    if (!this.loaded.has(nameOf(font)))
      throw new Refused(
        where,
        `Cannot write to node with unloaded font "${nameOf(font)}". Please call figma.loadFontAsync({ family: "${font.family}", style: "${font.style}" }) and await the returned promise first.`,
      );
  }
  load(font: FontName): void {
    if (!this.hasFont(font))
      throw new Refused("loadFontAsync", `The font "${nameOf(font)}" could not be loaded`);
    this.loaded.add(nameOf(font));
  }
  /** The style of a family that comes nearest to a weight, as Figma chooses for a variable. */
  closest(font: FontName, weight: number): FontName {
    const { italic } = weightOf(font.style);
    const [best] = this.fonts
      .filter((each) => each.family === font.family && weightOf(each.style).italic === italic)
      .map((each) => ({ each, off: Math.abs(weightOf(each.style).weight - weight) }))
      .sort((a, b) => a.off - b.off);
    return best?.each ?? font;
  }
  /**
   * Whether the variables that paints and effects are tied to are there, and are colours. Figma takes one
   * that was tied to the same variable before, but shows the colour that came with it from then on.
   */
  checkBound(where: string, list: readonly Tied[], before: readonly Tied[] = []): void {
    const had = new Set(tiesOf(before));
    for (const id of tiesOf(list)) {
      const variable = this.variable(id);
      if (!variable) throw new Refused(where, `no variable has the id "${id}"`);
      if (variable.resolvedType !== "COLOR")
        throw new Refused(where, `"${variable.name}" is no colour`);
      if (had.has(id))
        throw new Refused(where, `it is tied to "${variable.name}" already, and has to be cleared`);
    }
  }
  /** How wide and high some paths are, from their left upper corner. */
  reach(paths: readonly VectorPath[]): [number, number] {
    const subpaths = paths.flatMap(({ data }) => parsePath(data));
    if (subpaths.length === 0) return [0, 0];
    const { left, top, right, bottom } = boundsOf(subpaths);
    return [right - left, bottom - top];
  }
}
