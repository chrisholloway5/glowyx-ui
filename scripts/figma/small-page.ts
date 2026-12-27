/** Pages as the reader gives them, written by hand, for the tests of what is made of them. */
import type { KitVariable } from "../../apps/figma/src/kit.ts";
import type { Token } from "../theme/tokens.ts";
import { Drafter } from "./draft.ts";
import { type Dyes, makeDyes } from "./dyes.ts";
import type { PseudoBox, Reading } from "./open.ts";
import { MAPPED, PROPS, type Prop } from "./page/props.ts";
import type { RawBox, RawLabel, RawShape, RawText, Rect, Styles } from "./page/read.ts";
import { Palette } from "./paints.ts";
import { Placer } from "./place.ts";
import { makeBench, Ruler, settle } from "./try.ts";

type Said = Partial<Record<Prop | `said-${(typeof MAPPED)[number]}`, string>>;

/** What a browser gives for an element that no sheet speaks of. */
const plain: Said = {
  display: "block",
  position: "static",
  visibility: "visible",
  opacity: "1",
  "z-index": "auto",
  isolation: "auto",
  transform: "none",
  translate: "none",
  "overflow-x": "visible",
  "clip-path": "none",
  "flex-direction": "row",
  "flex-grow": "0",
  "outline-style": "none",
  "background-color": "rgba(0, 0, 0, 0)",
  "background-image": "none",
  "background-size": "auto",
  "background-clip": "border-box",
  "background-origin": "padding-box",
  "box-shadow": "none",
  color: "rgb(0, 0, 0)",
  "font-family": "Inter",
  "font-size": "14px",
  "font-weight": "400",
  "font-style": "normal",
  "letter-spacing": "normal",
  "line-height": "20px",
  "text-align": "start",
  "text-transform": "none",
  "text-decoration-line": "none",
  "white-space": "normal",
  "text-wrap-style": "auto",
  "writing-mode": "horizontal-tb",
  filter: "none",
  "backdrop-filter": "none",
  "mix-blend-mode": "normal",
  "mask-image": "none",
  "mask-size": "auto",
  "mask-position": "0% 0%",
  "mask-repeat": "repeat",
  "mask-composite": "add",
  "mask-origin": "border-box",
  "mask-clip": "border-box",
  fill: "rgb(0, 0, 0)",
  "fill-rule": "nonzero",
  stroke: "none",
  "stroke-width": "1px",
  "said-width": "auto",
  "said-height": "auto",
  ...Object.fromEntries(
    ["top", "right", "bottom", "left"].flatMap((side) => [
      [`border-${side}-style`, "none"],
      [`border-${side}-color`, "rgb(0, 0, 0)"],
      [`said-margin-${side}`, "0px"],
    ]),
  ),
};

const listOf = (said: Said): string[] => [
  ...PROPS.map((name) => said[name] ?? ""),
  ...MAPPED.map((name) => said[`said-${name}`] ?? ""),
];

/** How an element looks: at rest, and what is other by night. */
export interface Drawn {
  look?: Said;
  night?: Said;
  /** What the dyed runs give, for each coat: by day and night alike, and in the two runs of lengths. */
  dyed?: readonly { colours?: Said; sizes?: readonly [Said, Said] }[];
}

export class SmallPage {
  readonly #drawn = new Map<string, Drawn>();
  readonly #pseudos: Record<string, PseudoBox> = {};
  #last = 0;

  box(box: Rect, drawn: Drawn, kids: RawBox["kids"] = [], more: Partial<RawBox> = {}): RawBox {
    const key = String(++this.#last);
    this.#drawn.set(key, drawn);
    // Text has the style of the element it stands in.
    const own = kids.map((kid) => (kid.is === "text" && kid.key === "" ? { ...kid, key } : kid));
    return { is: "box", key, tag: "div", box, kids: own, ...more };
  }

  /** What a sheet puts into a box before all else. */
  before(box: RawBox, about: PseudoBox, look: Said): RawBox {
    const key = `${box.key}::before`;
    this.#drawn.set(key, { look });
    this.#pseudos[key] = about;
    return box;
  }

  /** How the words look that an empty field says by itself. */
  hint(field: RawBox, look: Said): RawBox {
    this.#drawn.set(`${field.key}::placeholder`, { look });
    return field;
  }

  /** Words on one line, whose letters are as high as a browser finds Inter's at 14 pixels. */
  text(
    text: string,
    [x, y, width, height = 17]: readonly [number, number, number, number?],
  ): RawText {
    return { is: "text", key: "", text, lines: [[x, y, width, height]] };
  }

  /** A shape of a drawing whose corner is at this place of the page. */
  shape(
    data: string,
    [x, y]: readonly [number, number],
    look: Said,
    more: Partial<RawShape> = {},
  ): RawShape {
    const { key } = this.box([0, 0, 0, 0], { look });
    return { is: "shape", key, data, matrix: [1, 0, 0, 1, x, y], within: [], ...more };
  }

  /** Words of a drawing. */
  label(text: string, box: Rect, look: Said, more: Partial<RawLabel> = {}): RawLabel {
    const { key } = this.box(box, { look });
    return { is: "label", key, text, box, scale: 1, within: [], ...more };
  }

  reading(root: RawBox, more: Partial<Reading> = {}): Reading {
    const roots = [root];
    const styles = (pick: (drawn: Drawn) => (Said | undefined)[]): Styles =>
      Object.fromEntries(
        [...this.#drawn].map(([key, drawn]) => [
          key,
          listOf(Object.assign({}, plain, ...pick(drawn).filter(Boolean))),
        ]),
      );
    return {
      ...{ roots, pseudos: this.#pseudos, gradients: {}, scales: {}, ...more },
      light: styles(({ look }) => [look]),
      dark: styles(({ look, night }) => [look, night]),
      coats: [0, 1].map((at) => ({
        colours: {
          light: styles(({ look, dyed }) => [look, dyed?.[at]?.colours]),
          dark: styles(({ look, night, dyed }) => [look, night, dyed?.[at]?.colours]),
        },
        sizes: [
          styles(({ look, dyed }) => [look, dyed?.[at]?.sizes?.[0]]),
          styles(({ look, dyed }) => [look, dyed?.[at]?.sizes?.[1]]),
        ] as const,
      })),
    };
  }
}

const token = (name: string, type: Token["type"]): Token => ({
  ...{ name, type, group: "core", description: "" },
});
export const smallDyes: Dyes = makeDyes(
  [
    ...[token("primary", "color"), token("card", "color"), token("button-bg", "color")],
    token("veil", "color"),
    ...[token("control", "size"), token("button-height", "size"), token("corner", "radius")],
    ...[token("shadow-sm", "shadow"), token("title-weight", "number")],
  ],
  new Set(["button-bg", "button-height"]),
);
const variable = (name: string, light: KitVariable["light"], dark?: KitVariable["dark"]) => ({
  ...{ name, path: `core/${name}`, light, description: "", scopes: [] },
  ...(dark !== undefined && { dark }),
  collection: dark === undefined ? ("Sizes" as const) : ("Colours" as const),
  type: dark === undefined ? ("FLOAT" as const) : ("COLOR" as const),
});

/**
 * `primary` is blue by day and light blue by night, `card` white and black, `veil` half of that, and
 * `control` 36 pixels.
 */
export const smallPalette = (): Palette =>
  new Palette(
    [
      variable("primary", [0, 0, 1, 1], [0.6, 0.6, 1, 1]),
      variable("card", [1, 1, 1, 1], [0, 0, 0, 1]),
      variable("button-bg", [1, 1, 1, 1], [0, 0, 0, 1]),
      variable("veil", [1, 1, 1, 0.5], [0, 0, 0, 0.5]),
      variable("control", 36),
      variable("button-height", 40),
      variable("corner", 8),
    ],
    [
      {
        name: "shadow-sm",
        shadows: [{ inner: false, x: 0, y: 1, blur: 2, spread: 0, color: [0, 0, 0, 0.1] }],
      },
    ],
    smallDyes,
  );

/** What a colour variable's dye looks like where it is used. */
export const dyeOf = (name: string, coat: 0 | 1 = 0): string =>
  smallDyes.coats[coat].colours[`--${name}`] ?? "rgba(0, 0, 0, 0)";
/** A length's dyes in both runs. */
export const lengthsOf = (name: string, prop: Prop, coat: 0 | 1 = 0): readonly [Said, Said] => {
  const [a, b] = smallDyes.coats[coat].sizes;
  return [{ [prop]: a[`--${name}`] ?? "" }, { [prop]: b[`--${name}`] ?? "" }];
};

/** Makes layers of an element, tries them in the stand-in, and says which frames had to give up their layout. */
export async function layersOf(from: SmallPage, root: RawBox, more: Partial<Reading> = {}) {
  const odd: string[] = [];
  const say = (what: string) => void odd.push(what);
  const drafter = new Drafter({
    reading: from.reading(root, more),
    palette: smallPalette(),
    odd: say,
  });
  const [draft] = drafter.draft(root, true);
  if (draft?.is !== "box") throw new Error("nothing to draw");
  const node = { ...new Placer(drafter, say).root(draft), x: 0, y: 0 };
  const ruler = new Ruler();
  ruler.note(node);
  const { kit, gave } = await settle(await makeBench(ruler), node);
  return { kit, gave, odd, pictures: [...drafter.pictures.values()] };
}
