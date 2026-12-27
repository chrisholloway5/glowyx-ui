import type { SidewaysScrollItemOwnProps, SidewaysScrollOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rowProps: PropDocs<SidewaysScrollOwnProps> = {
  label: {
    type: "string",
    required: true,
    description: 'What is in the row, such as "Projects". It names the region.',
  },
  minWidth: {
    type: "number",
    default: "768",
    description:
      "From which width of its own, in px, the page moves the row. Under it people swipe the row.",
  },
  pace: {
    type: "number",
    default: "1",
    description: "How many pixels the row goes for each one that the page scrolls.",
  },
  gap: { type: "number", default: "24", description: "The room between two items, in px." },
  progress: {
    type: "boolean",
    default: "true",
    description: "Shows a thin line with a light that marks the place.",
  },
  header: {
    type: "ReactNode",
    description: "What stands still above the row, such as a heading.",
  },
  onIndexChange: {
    type: "(index: number) => void",
    description: "Called with the number of the item, from 0, when people come to another one.",
  },
};

const itemProps: PropDocs<SidewaysScrollItemOwnProps> = {
  fill: {
    type: "boolean",
    default: "false",
    description: "Makes it as wide as the row. Without it, give it a width of its own.",
  },
};

export default {
  kind: "effect",
  id: "sideways-scroll",
  title: "Sideways Scroll",
  description: "A row of panels that goes sideways while the page scrolls down.",
  category: "interactive-effects",
  keywords: [
    "horizontal scroll",
    "scroll section",
    "pinned section",
    "panels",
    "gallery",
    "timeline",
  ],
  imports: ["SidewaysScroll", "SidewaysScrollItem"],
  usage: `export function Boats() {
  return (
    <SidewaysScroll label="Our boats" header={<h2>Our boats</h2>}>
      <SidewaysScrollItem className="w-96">Petrel, for four</SidewaysScrollItem>
      <SidewaysScrollItem className="w-96">Heron, for six</SidewaysScrollItem>
      <SidewaysScrollItem className="w-96">Osprey, for twelve</SidewaysScrollItem>
    </SidewaysScroll>
  );
}`,
  notes: [
    {
      id: "where",
      title: "Where the page moves it",
      text: "With a mouse, in a window that is at least 480px high, when the row fits in it with its heading. On a phone or a tablet, with reduced motion, with very large text, and before the script has run, it is a row that people swipe. When everything fits, it stands still.",
    },
    {
      id: "edges",
      title: "From edge to edge",
      text: "Give the section the page's margin as padding, and the same length to `--glowyx-sideways-scroll-bleed`. The panels then come from one edge of the window and leave at the other, and the first one still lines up with the heading. In a section without a margin, set it to `0px`, or the page is a little wider than the window.",
    },
    {
      id: "amount",
      title: "Not too much in it",
      text: "Everybody has to scroll past all of it to get on. Four to eight panels are enough, and a `pace` of 1.5 makes a long row shorter.",
    },
    {
      id: "nothing-sticks",
      title: "If it doesn't move",
      text: "Nothing can be held inside an element with `overflow: hidden` or `auto` that doesn't scroll itself, so the row stays one that people swipe. Use `overflow: clip` there, which cuts off in the same way.",
    },
  ],
  examples: [
    "sideways-scroll-projects",
    "sideways-scroll-timeline",
    "sideways-scroll-full",
    "sideways-scroll-sentence",
  ],
  exampleTitles: {
    "sideways-scroll-projects": "Projects under a heading",
    "sideways-scroll-timeline": "Years of a company",
    "sideways-scroll-full": "Panels as wide as the window",
    "sideways-scroll-sentence": "One long sentence",
  },
  props: [
    {
      component: "SidewaysScroll",
      rows: rowProps,
      inherits: {
        ...renderNote("div"),
        text: "Also takes any section attribute. More on render in",
      },
    },
    {
      component: "SidewaysScrollItem",
      rows: itemProps,
      inherits: { ...renderNote("div"), text: "Also takes any li attribute. More on render in" },
    },
  ],
  variables: [
    {
      name: "--glowyx-sideways-scroll-bleed",
      default: "0.375rem",
      description:
        "How far the row runs over the room at both sides, while its ends line up with the heading.",
      part: [">div", ">ul"],
    },
  ],
  panel: {
    controls: {
      SidewaysScroll: {
        minWidth: false,
        pace: { range: [0.5, 3, 0.5] },
        gap: { range: [0, 64, 8] },
      },
    },
  },
  variants: { axes: { progress: [true, false] } },
  accessibility:
    "A named region with a list, in reading order. Coming to something in the row with the Tab key brings it into sight, and a link to the `id` of an item leads to it. The page scrolls as it always does, by wheel, keys and scroll bar. A row that people swipe is a stop of the Tab key while there is more than fits, and the arrow keys scroll it.",
  motion:
    "Nothing moves by itself: the row goes only as far as somebody scrolls. With reduced motion it is a row that people swipe, at every width.",
} as const satisfies Item;
