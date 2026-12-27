import type { GoodsShelfGoodOwnProps, GoodsShelfNameOwnProps, GoodsShelfOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<GoodsShelfOwnProps> = {
  sizes: {
    type: "readonly (GoodsShelfSize | null | undefined)[]",
    description:
      "Required. The width and height of all that stand on it, in centimetres or any other measure. Its scale is worked out from them.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "How high the tallest thing is drawn, 8, 12 or 16rem, and how much room each has beside it.",
  },
  arrange: {
    type: '"start" | "spread"',
    default: '"start"',
    description:
      "start leaves the end of a board free that isn't full. spread sets a few things on one board, or on two or three that are equally full.",
  },
  children: {
    type: "ReactNode",
    description: "A GoodsShelfItem for each thing, with a key.",
  },
};

const goodProps: PropDocs<GoodsShelfGoodOwnProps> = {
  size: {
    type: "GoodsShelfSize | null",
    description:
      "How large it is in life. Without it, it stands there as a middling thing, a little more than half as high as the tallest.",
  },
  dimmed: {
    type: "boolean",
    default: "false",
    description: "Steps it back, for what is sold out. The tag keeps its contrast.",
  },
  children: {
    type: "ReactNode",
    description:
      'A picture of the thing alone, with a clear ground. It fills its box: give an img object-contain object-bottom, and alt="", as the name is on the tag.',
  },
};

const nameProps: PropDocs<GoodsShelfNameOwnProps> = {
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "3",
    description: "Which heading it is, for the outline of your page.",
  },
  className: { type: "string", description: "Classes for the heading." },
};

export default {
  kind: "component",
  id: "goods-shelf",
  title: "Goods Shelf",
  description:
    "Goods on boards from edge to edge, each as large beside the others as it is in life.",
  category: "commerce",
  keywords: [
    "product list",
    "shop shelf",
    "true to scale",
    "size comparison",
    "price tag",
    "display",
    "cut-out pictures",
  ],
  imports: ["GoodsShelf", "GoodsShelfGood", "GoodsShelfItem", "GoodsShelfName", "GoodsShelfTag"],
  usage:
    '<GoodsShelf sizes={[{ width: 10, height: 25 }]}>\n  <GoodsShelfItem>\n    <GoodsShelfGood size={{ width: 10, height: 25 }}>\n      <img src="/bottle.webp" alt="" className="object-contain object-bottom" />\n    </GoodsShelfGood>\n    <GoodsShelfTag>\n      <GoodsShelfName href="/bottle">Drinking bottle</GoodsShelfName>\n    </GoodsShelfTag>\n  </GoodsShelfItem>\n</GoodsShelf>',
  examples: ["goods-shelf-basic", "goods-shelf-many-boards"],
  exampleTitles: { "goods-shelf-many-boards": "A department on several boards" },
  notes: [
    {
      id: "scale",
      title: "When it is to scale, and when not quite",
      text: 'As long as the tallest thing is less than five times as high as the smallest, all are drawn to one scale. Beyond that a cup beside a bicycle would be a dot, so the small ones are drawn larger than life. Their order stays: what is higher is always drawn higher. `data-scale` on the list says which it is, `"true"` or `"eased"`: write "to scale" on your page only for the first.',
    },
    {
      id: "wall",
      title: "The wall behind it",
      text: "The shelf has no ground of its own. In a Section it takes the colours of its tone. On a ground of another colour, say it in `--glowyx-section-ground`, so that the boards and their shadows go with it.",
      code: '<div className="bg-(--glowyx-section-ground) [--glowyx-section-ground:var(--color-sky-100)]">\n  <GoodsShelf sizes={sizes}>…</GoodsShelf>\n</div>',
    },
  ],
  props: [
    {
      component: "GoodsShelf",
      rows: props,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
    { component: "GoodsShelfGood", rows: goodProps, inherits: partsNote },
    { component: "GoodsShelfName", rows: nameProps },
  ],
  variables: [
    {
      name: "--glowyx-goods-shelf-height",
      default: "12rem",
      description: "How high the tallest thing is drawn, where the column is wide enough.",
    },
    {
      name: "--glowyx-goods-shelf-gap",
      default: "2.5rem",
      description: "The space between a tag and the things on the next board.",
    },
    {
      name: "--glowyx-goods-shelf-board",
      type: "color",
      default: "color-mix(in oklab, var(--foreground) 18%, var(--background))",
      description: "The edge of the boards. Their upper side is a lighter shade of it.",
      part: "goods-shelf-board",
    },
    {
      name: "--glowyx-goods-shelf-board-height",
      default: "0.875rem",
      description: "How thick a board looks.",
      part: "goods-shelf-board",
    },
    {
      name: "--glowyx-goods-shelf-radius",
      type: "radius",
      default: "0.25rem",
      description: "The corners of the tags.",
      part: "goods-shelf-tag",
    },
  ],
  variants: { axes: { size: ["sm", "md", "lg"], arrange: ["start", "spread"] } },
  accessibility:
    "A list; give it a name with aria-label. The name on the tag is a heading and the one link of its item, and the whole item can be pressed. The pictures are decoration beside it, so their alt is empty: write a size that matters on the tag, since nobody hears how large a thing is drawn.",
  motion:
    "Under a pointer a thing is lifted from its board by 6px. With reduced motion it stays where it is.",
} as const satisfies Item;
