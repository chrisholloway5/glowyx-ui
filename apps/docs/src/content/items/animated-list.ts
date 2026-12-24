import type { AnimatedListOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const animatedListProps: PropDocs<AnimatedListOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "The items: an <li> each, or a component that passes style and its other props to one. Give them keys.",
  },
  color: {
    type: "string",
    default: "the theme's cobalt glow",
    description: "The light each item arrives in. Any CSS colour.",
  },
  duration: {
    type: "number",
    default: "0.7",
    description: "Seconds each item takes to settle.",
  },
  stagger: {
    type: "number",
    default: "0.08",
    description:
      "Seconds between the first item and the second. The gaps shrink down the list, so the last item starts within eight of them.",
  },
  delay: {
    type: "number",
    default: "0",
    description: "Seconds to wait before the first item. Items added later don't wait.",
  },
  replay: {
    type: "boolean",
    default: "false",
    description: "Plays it again each time the list comes back into view.",
  },
};

export default {
  kind: "effect",
  id: "animated-list",
  title: "Animated List",
  description: "A list whose items arrive one by one, each lit from behind.",
  category: "interactive-effects",
  keywords: [
    "activity feed",
    "notifications",
    "stagger",
    "list animation",
    "feature list",
    "reorder",
    "timeline",
  ],
  imports: ["AnimatedList"],
  usage:
    'export function Activity() {\n  const events = [\n    { id: 1, text: "Ana joined the team" },\n    { id: 2, text: "Version 2 is live" },\n  ];\n\n  return (\n    <AnimatedList style={{ display: "grid", gap: 12 }}>\n      {events.map((event) => (\n        <li key={event.id}>{event.text}</li>\n      ))}\n    </AnimatedList>\n  );\n}',
  notes: [
    {
      id: "items",
      title: "What an item is",
      text: "Each item is an `<li>`, or a component that passes `style` and its other props to one, such as `<Card render={<li />}>`. Give items keys. An item's own animation or opacity belongs on an element inside it. In React 18 the list's own `<style>` is its first child, so `first:`, `odd:` and `even:` on the items are one off there. `last:` is right.",
    },
    {
      id: "color",
      title: "The light",
      text: "The light shines round items that have a background. Bare rows only fade and rise.",
    },
    {
      id: "play-again",
      title: "Playing it again",
      text: "It plays once. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
    },
  ],
  examples: ["animated-list-activity-feed", "animated-list-feature-list"],
  props: [
    {
      component: "AnimatedList",
      rows: animatedListProps,
      inherits: { ...renderNote("ol"), text: "Also takes any ul attribute. More on render in" },
    },
  ],
  // Its props set the light and the pace while items arrive. Once they have, it is a plain list.
  variants: null,
  accessibility:
    'It stays an ordinary list, read in full from the start. New items are not announced: add `aria-live="polite"` when people need to hear them. An item that gets keyboard focus shows at once.',
  motion:
    "Items enter once, when the list is first seen, and all of them have settled in about 1.3 seconds. Items added later enter as they arrive, and the others slide to make room. It starts without JavaScript. People who ask for reduced motion see the list as it is.",
} as const satisfies Item;
