import type { CountUpOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const countUpProps: PropDocs<CountUpOwnProps> = {
  value: {
    type: "number",
    description: "The number to count to. It ends on exactly this, as the formatter writes it.",
  },
  from: {
    type: "number",
    default: "0",
    description:
      "The number to start from. With more digits than value, it starts at the largest number that fits: from 100 to 5, it counts from 9.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How to write the number, such as a currency, a percentage or a unit.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's own",
    description:
      'The language to write it in. Without it, that is "en-US" on the server and during hydration, and the visitor\'s own after that.',
  },
  duration: { type: "number", default: "1.4", description: "Seconds the count takes." },
  color: {
    type: "string",
    default: "the theme's cobalt glow",
    description:
      "The light of the number while it counts. The default is deepened to stay readable.",
  },
  delay: { type: "number", default: "0", description: "Seconds to wait before counting." },
  replay: {
    type: "boolean",
    default: "false",
    description: "Counts again, starting at from, each time the number comes back into view.",
  },
};

export default {
  kind: "effect",
  id: "count-up",
  title: "Count Up",
  description:
    "A number that counts up in light, each digit cooling to the text colour as it settles.",
  category: "text-effects",
  keywords: ["animated number", "counter", "number ticker", "statistics", "stat card", "metric"],
  imports: ["CountUp"],
  usage:
    'export function Revenue() {\n  return (\n    <p>\n      <CountUp value={12480} format={{ style: "currency", currency: "USD" }} /> this month\n    </p>\n  );\n}',
  notes: [
    {
      id: "play-again",
      title: "Playing it again",
      text: "It plays once. Give it a new `key` to play it again on demand, or set `replay` to play it each time it comes back into view. When you raise `duration` or `delay`, keep the whole under five seconds: what moves for longer needs a way to stop it.",
    },
    {
      id: "large-type",
      title: "Very large type",
      text: "A number never wraps, so a long one needs a smaller type size on a phone. Keep the type under about 140 pixels: above that, so much of the screen may change at each step of the count that it counts as flashing (WCAG 2.3.1).",
    },
  ],
  examples: ["count-up-big-number", "count-up-stat-cards"],
  props: [{ component: "CountUp", rows: countUpProps, inherits: renderNote("span") }],
  // Its props take any number, format and colour, so there are no looks to list.
  variants: null,
  size: {
    limit: 2_800,
    why: "It works out every row of the count for each digit, in any language's digits, before the first paint. That is what lets CSS play it without a render for each frame.",
  },
  accessibility:
    'Screen readers get only the final number, written for the reader\'s own language. A new value is not announced: if a change matters, say it in an element with role="status". The default colours keep their contrast in light and dark mode. Check your own.',
  motion:
    "It counts once, when it is first seen, and again from the number on screen when value changes. With reduced motion, the number is simply there.",
} as const satisfies Item;
