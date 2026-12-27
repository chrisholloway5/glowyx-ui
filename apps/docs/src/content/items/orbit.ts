import type { OrbitOwnProps, OrbitRingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const orbitProps: PropDocs<OrbitOwnProps> = {
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier for all rings: 2 is twice as fast, and 0 or less does what paused does. At 1 a round takes 30 seconds, on a small ring and on a large one.",
  },
  depth: {
    type: "boolean",
    default: "false",
    description:
      "Lets items pass behind the middle on the upper half of a ring, a little smaller, and in front of it on the lower half.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Holds everything where it is; it goes on from there.",
  },
};

const ringProps: PropDocs<OrbitRingOwnProps> = {
  radius: {
    type: "number",
    default: "1",
    description:
      "How large the ring is, from 0 to 1. At 1 its items touch the edge of the orbit from inside.",
  },
  speed: {
    type: "number",
    default: "1",
    description: "Speed multiplier for this ring. 0 or less holds it still.",
  },
  reverse: {
    type: "boolean",
    default: "false",
    description: "Turns against the clock.",
  },
  line: {
    type: '"solid" | "dashed" | "none"',
    default: '"solid"',
    description: "The circle that is drawn.",
  },
  start: {
    type: "number",
    default: "0",
    description: "Where the first item stands, in degrees clockwise from the top.",
  },
  arc: {
    type: "number",
    default: "360",
    description:
      "How much of the circle the items take, in degrees clockwise from start. With less than 360 they swing to and fro on that part.",
  },
  itemSize: {
    type: "number",
    default: "48",
    description:
      "The size of an item, in pixels, from 16 to 200. In a small orbit an item takes at most a fifth of its width.",
  },
};

const itemProps = {
  children: {
    type: "ReactNode",
    description:
      "An icon, a picture or a letter or two. An icon takes half the disc, a picture fills it.",
  },
} as const;

export default {
  kind: "effect",
  id: "orbit",
  title: "Orbit",
  description: "Icons or pictures that circle round something in the middle.",
  category: "interactive-effects",
  keywords: [
    "orbiting circles",
    "integrations",
    "circle of icons",
    "solar system",
    "rotating logos",
    "radial",
  ],
  imports: ["Orbit", "OrbitItem", "OrbitRing"],
  usageImports: [{ from: "lucide-react", names: ["Camera", "Mail", "Music", "Sun"] }],
  usage:
    'export function Apps() {\n  return (\n    <Orbit className="max-w-xs">\n      <Sun />\n      <OrbitRing aria-label="Works with">\n        <OrbitItem><Mail aria-label="Mail" /></OrbitItem>\n        <OrbitItem><Music aria-label="Music" /></OrbitItem>\n        <OrbitItem><Camera aria-label="Camera" /></OrbitItem>\n      </OrbitRing>\n    </Orbit>\n  );\n}',
  notes: [
    {
      id: "size",
      title: "The size",
      text: "It is a square as wide as its place, so give it a width: `max-w-sm`, or a column of a grid. In a parent that shrinks to fit it has none. Rings are shares of that width, so everything fits on a phone too.",
    },
    {
      id: "how-many",
      title: "How many fit",
      text: "In an orbit 320 px wide a ring at `radius={1}` holds 14 items of 48 px with some air between them, and one at `radius={0.5}` holds 7. A smaller `itemSize` makes room for more. Two or three rings with a few items each look better than one that is full.",
    },
    {
      id: "items",
      title: "One child, one item",
      text: "Each direct child of a ring is one item, so don't put several in a fragment. The items stand clockwise in their order in the code, whichever way the page is read. What isn't a ring stands in the middle.",
    },
  ],
  examples: ["orbit-tools", "orbit-people", "orbit-links", "orbit-fan"],
  picture: { whole: true },
  exampleTitles: {
    "orbit-tools": "Tools on two rings",
    "orbit-people": "People round a product, with depth",
    "orbit-links": "Items that lead somewhere",
    "orbit-fan": "A half circle in a card",
  },
  props: [
    { component: "Orbit", rows: orbitProps, inherits: renderNote("div") },
    {
      component: "OrbitRing",
      rows: ringProps,
      inherits: { ...renderNote("div"), text: "Also takes any ul attribute. More on render in" },
    },
    { component: "OrbitItem", rows: itemProps, inherits: renderNote("div") },
  ],
  variants: { axes: { line: ["solid", "dashed", "none"], depth: ["flat", "deep"] } },
  size: {
    limit: 3_200,
    why: "It is three parts in one file, with rings and fans, depth, items that spread anew without falling out of step, a speed and a direction that change without a jump, and a glide to rest that a moving link can't be hit without.",
  },
  accessibility:
    'Each ring is a list, so a screen reader says how many items there are: name it with `aria-label`. Give icons and pictures a name, or hide the ring with `aria-hidden="true"` and say it in one sentence beside it. The orbit rests under the pointer and while the keyboard is in it, so that a link can be hit. That is not enough for people who can\'t hover: give the page a button that sets `paused`.',
  motion:
    "The rings turn with CSS alone, and each item turns back by the same angle. It waits while it is off-screen or the tab is hidden. When the visitor has asked their system for reduced motion, everything stands still where the server drew it.",
} as const satisfies Item;
