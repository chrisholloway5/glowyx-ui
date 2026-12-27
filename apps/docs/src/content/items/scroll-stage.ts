import type { ScrollStageOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ScrollStageOwnProps> = {
  from: {
    type: '"tilted" | "small" | "low"',
    default: '"tilted"',
    description:
      "How it begins: leaning back like a lid, narrow with round corners, or below its place with a shadow that fades.",
  },
  amount: {
    type: "number",
    default: "0.5",
    description:
      "How far it is from its end when it begins, from 0 to 1. At 1 it leans back by 24 degrees, a third of its width is cut off at each side, or it lies 200px lower.",
  },
  start: {
    type: '"enter" | "load"',
    default: '"enter"',
    description:
      "Where the movement begins: when it comes into the window, or with the page at its top, for what can be seen already when the page opens.",
  },
  end: {
    type: '"center" | "top"',
    default: '"center"',
    description:
      "Where it is finished: with its middle in the middle of the window, or with its upper edge at the window's.",
  },
  bleed: {
    type: "boolean",
    default: "false",
    description: "Lets small grow to the edges of the window, or of the box that scrolls.",
  },
};

export default {
  kind: "effect",
  id: "scroll-stage",
  title: "Scroll Stage",
  description: "A screen or video that rises, straightens or grows to full width on scroll.",
  category: "interactive-effects",
  keywords: [
    "scroll animation",
    "container scroll",
    "3d scroll",
    "product screenshot",
    "hero image tilt",
    "expand on scroll",
    "full bleed video",
  ],
  imports: ["ScrollStage"],
  usage:
    'export function Product() {\n  return (\n    <ScrollStage>\n      <img src="/screen.png" alt="The dashboard with this week\'s orders" width={1200} height={750} />\n    </ScrollStage>\n  );\n}',
  notes: [
    {
      id: "hero",
      title: "Below a headline",
      text: 'What can be seen when the page opens has gone part of its way already. Set `start="load"` there: it then begins with the page at its top, and people see all of the movement. Without it, a browser that can\'t play an animation by scrolling leaves such a stage in its last place until people have scrolled past it, if a server drew the page: beginning late would be a jump.',
    },
    {
      id: "size",
      title: "Room from the start",
      text: "What is in it is laid out in its last size and place, and only drawn otherwise on the way. So the words below never move, and a film isn't resized while it plays. Give pictures and films a width and a height, or an aspect ratio.",
    },
    {
      id: "fixed",
      title: "What doesn't go in it",
      text: "Anything with `position: fixed`, and in a tilted one anything sticky too, no longer goes by the window inside it. Open dialogs and menus as usual: they are drawn outside.",
    },
    {
      id: "corners",
      title: "The corners of a small one",
      text: "They are cut by the stage, not by the picture. Set `--glowyx-scroll-stage-radius` for other ones. With `bleed` they become square as the picture reaches the edges.",
      code: "<ScrollStage from=\"small\" style={{ '--glowyx-scroll-stage-radius': '0.5rem' } as CSSProperties}>",
    },
    {
      id: "or-scene",
      title: "Or a Scroll Scene",
      text: "Scroll Stage never holds the page. For a stage that stays while several things happen on it, take Scroll Scene.",
    },
  ],
  examples: [
    "scroll-stage-screen",
    "scroll-stage-picture",
    "scroll-stage-phone",
    "scroll-stage-card",
  ],
  exampleTitles: {
    "scroll-stage-screen": "A screen under a headline",
    "scroll-stage-picture": "A picture that grows to both edges",
    "scroll-stage-phone": "A phone that rises",
    "scroll-stage-card": "A slight tilt for a card",
  },
  props: [{ component: "ScrollStage", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      from: ["tilted", "small", "low"],
      amount: [0.25, 0.5, 1],
      bleed: [false, true],
    },
    except: [
      { when: { from: ["tilted", "low"], bleed: [true] }, why: "Only small grows to the edges." },
    ],
  },
  variables: [
    {
      name: "--glowyx-scroll-stage-radius",
      type: "radius",
      default: "calc(var(--radius, 1rem) * 1.5)",
      description: "The corners of a small one, and of the light behind the others.",
      part: "scroll-box>span",
    },
  ],
  accessibility:
    "A plain box without a role: what is in it is read in its order, and everything can be pressed at every moment. When a link or a button in it gets the focus from the keyboard, a small one is shown whole. The page scrolls as it always does, and never sideways.",
  motion:
    "It moves only while people scroll, and as far as they scroll. Only transform, clip-path and opacity change. Where the browser can play an animation by scrolling, no script runs on the way. With reduced motion, on paper and without a script it stands in its last place.",
} as const satisfies Item;
