import type { CurtainRevealOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const curtainProps: PropDocs<CurtainRevealOwnProps> = {
  at: {
    type: '"bottom" | "top"',
    default: '"bottom"',
    description:
      "Where the back is: at the bottom, uncovered when the front has gone by, or at the top, where the front slides over it. Write the two parts in that order.",
  },
  edge: {
    type: '"rounded" | "shadow" | "straight"',
    default: '"rounded"',
    description:
      "How the front ends: with round corners and a shadow, with the shadow alone, or plain.",
  },
  depth: {
    type: "boolean",
    default: "false",
    description: "Lets the back drift a little and grow lighter while it is uncovered.",
  },
};

export default {
  kind: "effect",
  id: "curtain-reveal",
  title: "Curtain Reveal",
  description: "The page slides up off a footer that waited below it, or over a title.",
  category: "interactive-effects",
  keywords: [
    "footer reveal",
    "parallax footer",
    "uncover",
    "overlapping sections",
    "slide over",
    "fixed footer",
  ],
  imports: ["CurtainReveal", "CurtainRevealBack", "CurtainRevealFront"],
  usage: `export function Page() {
  return (
    <CurtainReveal>
      <CurtainRevealFront render={<main />}>
        <h1 className="px-6 py-24 font-semibold text-4xl">A week on the island</h1>
      </CurtainRevealFront>
      <CurtainRevealBack render={<footer />} className="dark bg-background p-6 text-foreground">
        The last boat leaves at nine.
      </CurtainRevealBack>
    </CurtainReveal>
  );
}`,
  notes: [
    {
      id: "colours",
      title: "Two surfaces",
      text: "The front has the colour of the page, so that it covers. Any other colour will do as long as nothing shows through it. Give the back its colour on `CurtainRevealBack` itself and not on something inside: with round corners it reaches a little below the front. The class `dark` turns the colours of everything in it, as in the first example.",
    },
    {
      id: "height",
      title: "A back of any height",
      text: "There is no height to write down, and a footer that wraps on a phone is no trouble. One that is higher than the window can be read from its first line: it is held until that has come out, and then goes on with the page. What opens in it while people see it, such as a list of links, grows downwards, and what they pressed stays in its place. At the top the back scrolls until its lower edge is in the window, and the front slides over it from there.",
    },
    {
      id: "not-held",
      title: "If the back isn't held",
      text: "CSS holds nothing inside an element with `overflow: hidden` or `auto` that doesn't scroll itself. The two parts then simply follow each other. Use `overflow: clip` on that element instead, which cuts off in the same way.",
    },
  ],
  examples: ["curtain-reveal-footer", "curtain-reveal-title", "curtain-reveal-depth"],
  exampleTitles: {
    "curtain-reveal-footer": "A footer below the page",
    "curtain-reveal-title": "A page that slides over its title",
    "curtain-reveal-depth": "With depth",
  },
  props: [{ component: "CurtainReveal", rows: curtainProps, inherits: renderNote("div") }],
  variables: [
    {
      name: "--glowyx-curtain-reveal-radius",
      type: "radius",
      default: "2.5rem",
      description: "The round corners of the front.",
      part: "scroll-box>div",
    },
    {
      name: "--glowyx-curtain-reveal-rim",
      type: "color",
      default:
        "color-mix(in oklab, var(--glow-1, oklch(0.58 0.22 265)) calc(25% + 45% * var(--glow-dark, 0)), transparent)",
      description: "The line of light on the edge of the front.",
      part: "scroll-box>div",
    },
  ],
  // At the other end the parts would have to change places too.
  panel: { controls: { CurtainReveal: { at: false } } },
  variants: {
    axes: { at: ["bottom", "top"], edge: ["rounded", "shadow", "straight"], depth: ["no", "yes"] },
  },
  accessibility:
    "Both parts are in the page in the order in which they are read. If somebody comes with the Tab key to something in the back that is covered, the page scrolls until the back is free. The page scrolls as it always does, by wheel, finger, keys and scroll bar.",
  motion:
    "Things move only while people scroll, and as far as they scroll. With reduced motion the back is still held, because that follows the scrolling alone, but `depth` does nothing. While the back is covered nothing in it runs, and on paper the two follow each other.",
  size: {
    limit: 2700,
    why: "It holds a back of any height at either end, brings what has the focus out from behind the front, leads links to it, and keeps in its place what people press in it.",
  },
} as const satisfies Item;
