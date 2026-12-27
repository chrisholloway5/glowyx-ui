import type { PulseRingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const pulseRingProps: PropDocs<PulseRingOwnProps> = {
  color: {
    type: "string",
    default: '"var(--primary)"',
    description: "The rings' colour, any CSS colour.",
  },
  rings: {
    type: "number",
    default: "2",
    description: "Rings in each pulse, from 1 to 4. They leave one after the other.",
  },
  distance: {
    type: "number",
    default: "10",
    description: "How far the rings go out, in pixels, from 2 to 100.",
  },
  speed: {
    type: "number",
    default: "1",
    description:
      "Speed multiplier: 2 is twice as fast, and 0 or less does what paused does. At 1 there is a pulse every 1.5 seconds.",
  },
  repeat: {
    type: "number",
    default: "Infinity",
    description: "How many pulses there are before it comes to rest. 3 end within five seconds.",
  },
  active: {
    type: "boolean",
    default: "true",
    description:
      "Whether there is something to notice. When it turns false, the rings that are under way finish. When it turns true again, the pulses start anew.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Shows one still ring instead.",
  },
};

export default {
  kind: "effect",
  id: "pulse-ring",
  title: "Pulse Ring",
  description: "Rings that spread from a small thing people should notice.",
  category: "interactive-effects",
  keywords: [
    "ping",
    "pulse",
    "ripple",
    "attention",
    "live indicator",
    "map marker",
    "incoming call",
  ],
  imports: ["IconButton", "PulseRing"],
  usageImports: [{ from: "lucide-react", names: ["Bell"] }],
  usage:
    'export function News() {\n  return (\n    <PulseRing repeat={3}>\n      <IconButton label="2 new messages" variant="outline">\n        <Bell />\n      </IconButton>\n    </PulseRing>\n  );\n}',
  notes: [
    {
      id: "repeat",
      title: "Three times is enough",
      text: "Prefer `repeat={3}`. It ends within five seconds, so it needs no button to stop it, and people have seen it by then. Let it go on only for what goes on itself, such as a call that rings, and give the page a pause button that sets `paused`.",
    },
    {
      id: "room",
      title: "Room for the rings",
      text: "The rings take no space, so leave as much around the thing as `distance` says. A parent with `overflow: hidden` cuts them off.",
    },
    {
      id: "shape",
      title: "The shape",
      text: "The rings take the size and the corners of the first element inside. If the rounded one is further in, say its radius yourself, in pixels:",
      code: '<PulseRing style={{ "--glowyx-pulse-ring-radius": "12px" } as CSSProperties}>…</PulseRing>',
    },
  ],
  examples: [
    "pulse-ring-new-feature",
    "pulse-ring-call-button",
    "pulse-ring-live-dot",
    "pulse-ring-map-points",
  ],
  picture: { example: "pulse-ring-call-button", after: 500 },
  exampleTitles: {
    "pulse-ring-new-feature": "Three pulses round something new",
    "pulse-ring-call-button": "An incoming call",
    "pulse-ring-live-dot": "Beside the word Live",
    "pulse-ring-map-points": "Places on a map",
  },
  props: [{ component: "PulseRing", rows: pulseRingProps, inherits: renderNote("span") }],
  // How many rings there are can't be told apart in a still picture: they leave one after the other.
  variants: { axes: { distance: [8, 18], state: ["pulsing", "still"] } },
  accessibility:
    "The rings are hidden from assistive tech, and a pulse says nothing in words. So the thing inside needs a name that does, such as “Incoming call” or “2 new messages”. What pulses for longer than five seconds needs a way to stop it: a button that sets `paused`. In forced colours one still ring is drawn.",
  motion:
    "The rings grow in their own small drawing, so nothing on the page is laid out again, and what is inside never moves. They wait while they are off-screen or the tab is hidden. When the visitor has asked their system for reduced motion, one ring stands still half way.",
  variables: [
    {
      name: "--glowyx-pulse-ring-line",
      default: "2px",
      description: "How thick a ring is when it sets out. It gets thinner on its way.",
      part: ">rect",
    },
  ],
} as const satisfies Item;
