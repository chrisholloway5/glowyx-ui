import type { StickyCardsOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cardsProps: PropDocs<StickyCardsOwnProps> = {
  top: {
    type: "number",
    default: "24",
    description:
      "Where the first card is held: so many px below the top of the window, or of the box that scrolls. It counts from below the bars that write `--glowyx-sticky-top` or `--glowyx-inset-top`, as App Shell and useEdgeInset do.",
  },
  peek: {
    type: "number",
    default: "16",
    description:
      "How much of each card stays in sight above the next one, in px. It is less when all of them together would take a third of the window.",
  },
  recede: {
    type: '"none" | "shrink" | "shrink-dim"',
    default: '"shrink"',
    description:
      "What the cards below do: get a little smaller with each card on top of them, darker as well, or neither.",
  },
  gap: {
    type: "number",
    default: "48",
    description: "The space between two cards before they are held, in px.",
  },
};

export default {
  kind: "effect",
  id: "sticky-cards",
  title: "Sticky Cards",
  description: "Cards that are held at the top and pile up while people scroll.",
  category: "interactive-effects",
  keywords: [
    "stacking cards",
    "card stack",
    "scroll stack",
    "sticky scroll",
    "pinned cards",
    "overlapping cards",
  ],
  imports: ["Card", "CardDescription", "CardHeader", "CardTitle", "StickyCard", "StickyCards"],
  usage: `export function Reasons() {
  return (
    <StickyCards>
      <StickyCard>
        <Card>
          <CardHeader>
            <CardTitle>Repairs in a week</CardTitle>
            <CardDescription>Bring it on Monday, ride home on Friday.</CardDescription>
          </CardHeader>
        </Card>
      </StickyCard>
      <StickyCard>
        <Card>
          <CardHeader>
            <CardTitle>Parts for old bikes</CardTitle>
            <CardDescription>We make what nobody sells any more.</CardDescription>
          </CardHeader>
        </Card>
      </StickyCard>
    </StickyCards>
  );
}`,
  notes: [
    {
      id: "heights",
      title: "High and low cards",
      text: "Cards can have any height. One that is higher than the window goes on until its lower edge can be read, and only then does the next one slide over it. Where a low card lies on a high one, the foot of the high one is cut off, so that nothing sticks out below.",
    },
    {
      id: "breakpoints",
      title: "Other numbers on a phone",
      text: "The three numbers are CSS variables too. Set them in a class instead of the props when they depend on the width of the window.",
      code: '<StickyCards className="[--glowyx-sticky-cards-peek:0.5rem] md:[--glowyx-sticky-cards-peek:3.5rem]">\n  …\n</StickyCards>',
    },
    {
      id: "nothing-sticks",
      title: "If the cards aren't held",
      text: "CSS holds nothing inside an element with `overflow: hidden` or `auto` that doesn't scroll itself. The cards then stay a plain list. Use `overflow: clip` on that element instead, which cuts off in the same way and lets things stick.",
    },
  ],
  examples: ["sticky-cards-features", "sticky-cards-steps", "sticky-cards-mixed"],
  exampleTitles: {
    "sticky-cards-features": "Four cards with pictures",
    "sticky-cards-steps": "Steps whose titles stay in sight",
    "sticky-cards-mixed": "Cards of different heights",
  },
  props: [{ component: "StickyCards", rows: cardsProps, inherits: renderNote("div") }],
  variables: [
    {
      name: "--glowyx-sticky-cards-top",
      default: "1.5rem",
      description: "How far below the top the first card is held. The top prop sets it.",
      part: "scroll-box>li",
    },
    {
      name: "--glowyx-sticky-cards-peek",
      default: "1rem",
      description:
        "How much of each card stays in sight above the next one. The peek prop sets it.",
      part: "scroll-box>ul",
    },
    {
      name: "--glowyx-sticky-cards-gap",
      default: "3rem",
      description: "The space between two cards before they are held. The gap prop sets it.",
      part: "scroll-box>ul",
    },
    {
      name: "--glowyx-sticky-cards-rim",
      type: "color",
      default:
        "color-mix(in oklab, var(--glow-1, oklch(0.58 0.22 265)) calc(40% + 30% * var(--glow-dark, 0)), transparent)",
      description: "The line of light on the upper edge of a card.",
      part: "scroll-box>span",
    },
  ],
  variants: {
    axes: {
      recede: ["none", "shrink", "shrink-dim"],
      peek: ["none", "small", "large"],
    },
  },
  size: {
    limit: 2600,
    why: "It measures its cards, because one that is higher than the window has to be read to its end before the next one covers it, and it cuts what would stick out below a lower one.",
  },
  accessibility:
    "It is a list, read in order. The page scrolls as it always does, by wheel, finger, keys and scroll bar. If somebody comes with the Tab key to something in a card that others cover, the page scrolls to where that card is free. The browser's search finds words in covered cards too, but it doesn't uncover them.",
  motion:
    "Cards move only while people scroll, and as far as they scroll. With reduced motion they are still held, because that follows the scrolling alone, but they don't get smaller or darker. On paper, without a script and in a window lower than 480 px they are a plain list.",
} as const satisfies Item;
