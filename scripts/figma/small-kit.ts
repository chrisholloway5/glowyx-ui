/** A kit small enough to read, for the tests of the plugin. */
import type {
  Kit,
  KitFrame,
  KitIcon,
  KitNode,
  KitSet,
  KitText,
  KitVariable,
  KitVariant,
} from "../../apps/figma/src/kit.ts";
import { printFor } from "../../apps/figma/src/print.ts";

const colour = (name: string, day: number, night: number, more: Partial<KitVariable> = {}) =>
  ({
    name,
    path: `core/${name}`,
    collection: "Colours",
    type: "COLOR",
    light: [day, day, day, 1],
    dark: [night, night, night, 1],
    description: `The colour ${name}.`,
    scopes: ["ALL_SCOPES"],
    ...more,
  }) satisfies KitVariable;

const number = (name: string, collection: KitVariable["collection"], light: number) =>
  ({
    name,
    path: `sizes/${name}`,
    collection,
    type: "FLOAT",
    light,
    description: `The size ${name}.`,
    scopes: collection === "Corners" ? ["CORNER_RADIUS"] : ["WIDTH_HEIGHT", "GAP"],
  }) satisfies KitVariable;

export const words = (text: string, more: Partial<KitText> = {}): KitText => ({
  kind: "text",
  name: "label",
  ...{ x: 12, y: 8, width: text.length * 7.7, height: 20 },
  across: "HUG",
  down: "HUG",
  lines: 1,
  runs: [
    {
      ...{ text, family: "sans", weight: 500, size: 14, line: 20 },
      fill: { kind: "solid", color: [1, 1, 1, 1], variable: "background" },
    },
  ],
  ...more,
});

export const button = (children: readonly KitNode[], more: Partial<KitFrame> = {}): KitFrame => ({
  kind: "frame",
  name: "button",
  ...{ x: 0, y: 0, width: 80, height: 36 },
  across: "HUG",
  down: "FIXED",
  layout: {
    direction: "HORIZONTAL",
    gap: 8,
    padding: [0, 12, 0, 12],
    main: "MIN",
    cross: "CENTER",
  },
  fills: [{ kind: "solid", color: [0.2, 0.2, 0.2, 1], variable: "primary" }],
  radius: [8, 8, 8, 8],
  bound: { height: "control", topLeftRadius: "corner" },
  children,
  ...more,
});

export const variant = (values: KitVariant["values"], node: KitFrame): KitVariant => ({
  values,
  node,
  print: printFor(JSON.stringify(node)),
});

export const buttonSet = (more: Partial<KitSet> = {}): KitSet => ({
  id: "button",
  name: "Button",
  description: "Starts something.",
  link: "https://example.com/button/",
  texts: { label: "Save" },
  variants: ["default", "outline"].flatMap((look) =>
    ["md", "sm"].map((size) =>
      variant(
        { variant: look, size },
        button(
          [words("Save", { property: "label" })],
          look === "outline"
            ? {
                fills: [],
                stroke: {
                  paint: { kind: "solid", color: [0.2, 0.2, 0.2, 1], variable: "primary" },
                  weight: 1,
                  align: "INSIDE",
                },
              }
            : { shadowStyle: "shadow-sm", shadows: [shadow] },
        ),
      ),
    ),
  ),
  ...more,
});

const shadow = { inner: false, x: 0, y: 1, blur: 2, spread: 0, color: [0, 0, 0, 0.05] } as const;

const SQUARE = "M 0 0 L 10 0 L 10 10 L 0 10 Z";
export const icon = (id: string, data = SQUARE): KitIcon => {
  const ink = { x: 7, y: 7, data };
  const styles = {
    ...{ outline: { ink }, thin: { ink }, bold: { ink }, solid: { ink } },
    duotone: { ink, tone: { ...ink, opacity: 0.3 } },
  };
  return { id, title: id, tags: [id, "shape"], styles, print: printFor(id + data) };
};

export const smallKit = (more: Partial<Kit> = {}): Kit => ({
  version: "1.2.3",
  fonts: { sans: "Inter", mono: "JetBrains Mono", serif: "Source Serif 4" },
  variables: [
    colour("background", 1, 0.05),
    colour("foreground", 0.1, 0.95),
    colour("muted-foreground", 0.4, 0.6),
    colour("border", 0.9, 0.2),
    colour("primary", 0.2, 0.8),
    colour("ring", 0.2, 0.8, { alias: "primary" }),
    number("control", "Sizes", 36),
    number("corner", "Corners", 8),
  ],
  textStyles: [
    {
      name: "body/md",
      description: "Running text.",
      run: { family: "sans", weight: 400, size: 14, line: 20 },
    },
  ],
  effectStyles: [
    { name: "shadow-sm", path: "shadows/sm", description: "A low shadow.", shadows: [shadow] },
  ],
  categories: [
    { id: "forms", title: "Forms", components: ["button"] },
    { id: "layout", title: "Layout", components: ["card"] },
  ],
  icons: [{ id: "shapes", title: "Shapes", count: 2 }],
  parts: {
    button: {
      component: { id: "button", title: "Button", category: "forms", sets: [buttonSet()] },
      pictures: {},
    },
    card: {
      component: {
        id: "card",
        title: "Card",
        category: "layout",
        sets: [
          {
            ...{ id: "card", name: "Card", description: "Holds things.", texts: {} },
            link: "https://example.com/card/",
            variants: [variant({}, button([words("Hello")], { name: "card" }))],
          },
        ],
      },
      pictures: {},
    },
  },
  iconSets: { shapes: [icon("square"), icon("box")] },
  ...more,
});
