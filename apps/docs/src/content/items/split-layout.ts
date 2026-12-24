import type { SplitLayoutAsideOwnProps, SplitLayoutOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<SplitLayoutOwnProps> = {
  side: {
    type: '"start" | "end"',
    default: '"end"',
    description: "Where the narrow part stands while both are side by side.",
  },
  asideWidth: {
    type: "number | string",
    default: '"20rem"',
    description:
      "How wide the narrow part is, and never more than half. A number counts quarter rems.",
  },
  stackBelow: {
    type: '"sm" | "md" | "lg" | "never"',
    default: '"md"',
    description:
      "The width of the layout itself, not of the screen, below which the parts stand one below the other: 36, 44 or 56rem.",
  },
  gap: {
    type: "Responsive<number | string>",
    default: "8, and 12 from 64rem on",
    description:
      "The room between the parts. Different values for different widths go by the width of the layout too.",
  },
  equal: {
    type: "boolean",
    default: "false",
    description: "Makes two halves, whatever is in them. asideWidth then does nothing.",
  },
  align: {
    type: '"start" | "center" | "stretch"',
    default: '"start"',
    description: "Where the lower part stands up and down beside the higher one.",
  },
  divided: {
    type: "boolean",
    default: "false",
    description: "Draws a line between the parts, beside each other and one below the other.",
  },
};

const asideProps: PropDocs<SplitLayoutAsideOwnProps> = {
  sticky: {
    type: "boolean",
    default: "false",
    description:
      "Keeps it in sight while the main part scrolls past. What is higher than the window scrolls by itself. Only while the parts stand side by side.",
  },
};

export default {
  kind: "component",
  id: "split-layout",
  title: "Split Layout",
  description: "A main part with a narrower one beside it, which goes below when space runs out.",
  category: "layout",
  keywords: ["two columns", "aside", "sidebar layout", "main and aside", "halves", "sticky aside"],
  imports: ["SplitLayout", "SplitLayoutAside", "SplitLayoutMain"],
  usage:
    '<SplitLayout>\n  <SplitLayoutMain>…</SplitLayoutMain>\n  <SplitLayoutAside aria-label="Notes">…</SplitLayoutAside>\n</SplitLayout>',
  examples: [
    "split-layout-basic",
    "split-layout-form",
    "split-layout-sticky",
    "split-layout-halves",
  ],
  exampleTitles: {
    "split-layout-form": "An explanation beside fields",
    "split-layout-sticky": "An order box that stays",
    "split-layout-halves": "Two halves",
  },
  notes: [
    {
      id: "order",
      title: "Which part comes first",
      text: 'The one you write first. That is the order in which the parts stack, are read out and are reached by Tab. `side` only says where the narrow part stands beside the other. With `side="start"` write the aside first, or people see it first and reach it last.',
      code: '<SplitLayout side="start">\n  <SplitLayoutAside>…</SplitLayoutAside>\n  <SplitLayoutMain>…</SplitLayoutMain>\n</SplitLayout>',
    },
    {
      id: "its-own-width",
      title: "Its own width decides",
      text: "Beside an open sidebar, in a dialog or in a card there is less room than the screen has. The parts stack when the layout itself is narrower than `stackBelow`, so it is right in all of them. On paper they always stack.",
    },
    {
      id: "without-the-aside",
      title: "Without the narrow part",
      text: "Leave the `SplitLayoutAside` out, and the main part takes all the room. The aside has to be a direct child, though it may come from a component of yours.",
    },
    {
      id: "sticky",
      title: "An aside that stays",
      text: "It stands below the header and all else that tells the page its height, as Sticky Bar and App Shell do. For a header of your own set `--glowyx-inset-top` on the page. An element around it with `overflow: hidden` keeps it from sticking: use `overflow: clip` there. It reaches 6px past its edges, as room for focus rings, so give the page a margin at that side.",
    },
    {
      id: "drag",
      title: "When people choose the width",
      text: "For panels with a border that can be dragged there is Resizable Panels.",
    },
  ],
  props: [
    { component: "SplitLayout", rows: props, inherits: partsNote },
    { component: "SplitLayoutAside", rows: asideProps },
  ],
  variants: {
    axes: { side: ["end", "start"], equal: ["off", "on"], divided: ["off", "on"] },
    except: [
      { when: { side: ["start"], equal: ["on"] }, why: "Of two halves neither is the narrow one." },
    ],
  },
  accessibility:
    "The narrow part is an aside, so give it a name. With render={<div />} it is no landmark, for what belongs to the main part. The order of the document is the order in which the parts stack. An aside that scrolls by itself can be reached by Tab when nothing in it can. At 400% zoom the parts stack.",
} as const satisfies Item;
