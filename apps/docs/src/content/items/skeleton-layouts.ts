import type {
  SkeletonCardsOwnProps,
  SkeletonFitOwnProps,
  SkeletonRowsOwnProps,
  SkeletonTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const animation: PropRow = {
  type: '"pulse" | "shimmer" | "none"',
  default: '"pulse"',
  description:
    "What the shapes do while people wait: pulse fades them, shimmer sends one band of light through the whole group. With reduced motion both hold still.",
};

const textProps: PropDocs<SkeletonTextOwnProps> = {
  lines: { type: "number", default: "3", description: "How many lines." },
  lastLine: {
    type: "number",
    default: "0.6",
    description: "How long the last line is, as a share of the width from 0 to 1.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The text it stands for: 14, 16 or 18px with the line height that belongs to it. For any other, give the text's own classes as className.",
  },
  animation,
};

const rowsProps: PropDocs<SkeletonRowsOwnProps> = {
  rows: { type: "number", default: "5", description: "How many rows. None draws nothing." },
  media: {
    type: '"none" | "circle" | "square"',
    default: '"none"',
    description:
      "What stands at the start of each row: a round picture for people, a square one for things.",
  },
  lines: {
    type: "1 | 2",
    default: "1",
    description: "Lines of text in the first column: a name, or a name with a detail under it.",
  },
  columns: {
    type: "number | readonly string[]",
    description:
      'Gives it the look of a table: so many columns, or the width of each, such as ["2fr", "1fr", "6rem"]. In a real table only their number counts. Without it, a list.',
  },
  inTable: {
    type: "boolean",
    default: "false",
    description:
      "Draws tr elements, for a TableBody. className and the other props then go to every row, and ref and id to the first.",
  },
  animation,
};

const cardsProps: PropDocs<SkeletonCardsOwnProps> = {
  count: { type: "number", default: "3", description: "How many cards. None draws nothing." },
  media: { type: '"none" | "top"', default: '"none"', description: "A picture over the text." },
  minWidth: {
    type: "string",
    default: '"16rem"',
    description: "The least width of a card, as CSS. As many stand in a row as have it.",
  },
  animation,
};

const fitProps: PropDocs<SkeletonFitOwnProps> = {
  loading: {
    type: "boolean",
    description:
      "Required. Covers the content with shapes, and keeps the pointer, the keyboard and screen readers out of it.",
  },
  animation,
};

export default {
  kind: "component",
  id: "skeleton-layouts",
  title: "Skeleton Layouts",
  description: "Loading shapes for text, rows and cards, or for any content you already have.",
  category: "feedback",
  keywords: [
    "loading placeholder",
    "skeleton text",
    "skeleton table",
    "skeleton card",
    "shimmer",
    "layout shift",
    "suspense fallback",
    "content loader",
  ],
  imports: ["SkeletonText"],
  usage:
    'export function ArticleLoading() {\n  return (\n    <div className="space-y-3">\n      <SkeletonText lines={1} lastLine={0.5} className="text-2xl" />\n      <SkeletonText lines={4} />\n    </div>\n  );\n}',
  examples: [
    "skeleton-layouts-text",
    "skeleton-layouts-rows",
    "skeleton-layouts-table",
    "skeleton-layouts-cards",
    "skeleton-layouts-fit",
    "skeleton-layouts-known-title",
  ],
  exampleTitles: {
    "skeleton-layouts-rows": "A list of people",
    "skeleton-layouts-table": "In a real table",
    "skeleton-layouts-cards": "Cards with a shimmer",
    "skeleton-layouts-fit": "Over your own component",
    "skeleton-layouts-known-title": "A title that is known",
  },
  notes: [
    {
      id: "which",
      title: "Which one",
      text: "SkeletonFit takes its measures from the component itself, so it fits whatever you build and stays right when that changes. It needs sample words, about as long as the real ones. The other three need nothing, and are the lighter choice for plain text, a list or a table. For a shape none of them has, put single Skeletons together.",
    },
    {
      id: "same-height",
      title: "As high as what follows",
      text: "A skeleton is there so that the page doesn't jump. SkeletonText counts in lines of text, not in bars: give it the classes of the text it stands for, and as many lines. A row has the padding of a TableRow; a list with other spacing or larger pictures says so by `className`:",
      code: '<SkeletonRows\n  media="square"\n  lines={2}\n  className="[&_[data-slot=skeleton-row]]:py-4 [&_[data-slot=skeleton-media]]:size-14"\n/>',
    },
    {
      id: "fit",
      title: "What SkeletonFit covers",
      text: 'Text gets one bar with straight ends for each line, as long as its words. Pictures, icons, buttons, links with buttonVariants(), fields, avatars and badges become one block with their own corners. Native checkboxes, radio buttons and sliders turn pale. The frame around them stays. Two marks change that: `data-skeleton="block"` makes one shape of an element, such as a chart or a tag of your own, and `data-skeleton="keep"` leaves one as it is. Words that stand loose beside a kept element stay too: put them in an element of their own.',
      code: '<CardTitle data-skeleton="keep">Sales this week</CardTitle>\n<div data-skeleton="block" className="h-40 rounded-sm">\n  <SalesChart />\n</div>',
    },
    {
      id: "suspense",
      title: "With Suspense",
      text: "All four can be drawn by a server component, and run no script, so they do as a fallback. There SkeletonFit is always `loading`, and the real component is mounted on its own when it is ready.",
      code: "<Suspense\n  fallback={\n    <SkeletonFit loading>\n      <ProductCard product={sampleProduct} />\n    </SkeletonFit>\n  }\n>\n  <Product id={id} />\n</Suspense>",
    },
  ],
  props: [
    { component: "SkeletonText", rows: textProps, inherits: renderNote("div") },
    { component: "SkeletonRows", rows: rowsProps, inherits: renderNote("div") },
    { component: "SkeletonCards", rows: cardsProps, inherits: renderNote("div") },
    { component: "SkeletonFit", rows: fitProps, inherits: renderNote("div") },
  ],
  picture: { example: "skeleton-layouts-cards" },
  variants: {
    axes: {
      shape: ["text", "rows", "cards", "fit"],
      media: ["none", "circle", "square", "top"],
      size: ["sm", "md", "lg"],
      animation: ["pulse", "shimmer", "none"],
    },
    except: [
      {
        when: { shape: ["text", "fit"], media: ["circle", "square", "top"] },
        why: "Only rows and cards have a picture of their own.",
      },
      { when: { shape: ["rows"], media: ["top"] }, why: "A row has its picture at the start." },
      {
        when: { shape: ["cards"], media: ["circle", "square"] },
        why: "A card has its picture on top.",
      },
      {
        when: { shape: ["rows", "cards", "fit"], size: ["sm", "lg"] },
        why: "Only SkeletonText has a size.",
      },
    ],
  },
  accessibility:
    "All shapes are hidden from screen readers, and the content of a loading SkeletonFit can't be read, focused or pressed, so nobody hears invented names. That includes a kept title. Name the region around it, set aria-busy on it while it loads, and say in text what is loading if it takes long. Don't turn loading on while somebody works in the content: the focus would be lost. In forced colours each shape is a thin outline, and each line of text in a SkeletonFit a thin line.",
  motion:
    "The pulse takes two seconds, the shimmer 1.6. One shimmer runs through a whole group, in the direction of the text. With reduced motion the shapes hold still.",
} as const satisfies Item;
