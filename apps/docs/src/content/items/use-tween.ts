import type { UseTweenOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseTweenOptions> = {
  duration: {
    type: "number",
    default: "400",
    description:
      "How long the way takes, in milliseconds. A duration of 0 or less goes to the value at once.",
    range: [0, 5000, 50],
  },
  easing: {
    type: "(time: number) => number",
    default: "(time) => 1 - (1 - time) ** 3",
    description:
      "How far the way is, from 0 to 1, for a share of its time. A new one counts from the next change of value.",
  },
  jump: {
    type: "boolean",
    default: "false",
    description: "Go to the value at once, in the same render, and call `onDone`.",
  },
  onDone: {
    type: "(value: number) => void",
    description:
      "Called with the value once it has arrived, also after a jump. Not at the first render, and not for a way that a new value broke off.",
  },
};

export default {
  kind: "hook",
  id: "use-tween",
  title: "useTween",
  description: "Leads a number to its new value over time, for charts, meters and sums.",
  category: "hooks",
  keywords: [
    "animation",
    "count up",
    "interpolate",
    "transition",
    "chart",
    "meter",
    "progress",
    "number",
  ],
  imports: ["useTween"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Total({ price }: { price: number }) {
  const shown = useTween(price, { duration: 600 });

  return (
    <p>
      <span aria-hidden="true">{Math.round(shown)}</span>
      <span className="sr-only">{price}</span>
    </p>
  );
}`,
  clientUsage: true,
  examples: ["use-tween-basic", "use-tween-meter"],
  exampleTitles: {
    "use-tween-basic": "A sum that runs to its new value",
    "use-tween-meter": "A bar that follows a number",
  },
  notes: [
    {
      id: "reduced-motion",
      title: "Reduced motion",
      text: "When the system asks for reduced motion the number goes to its value at once, in the same render, and `onDone` is called too. You don't have to read the setting yourself.",
    },
    {
      id: "screen-readers",
      title: "Numbers that run",
      text: "A number that counts is read aloud at every step or not at all. Hide the running one with `aria-hidden` and give a screen reader the final value in an element of its own, as both examples do.",
    },
    {
      id: "one-way",
      title: "One way at a time",
      text: "A new value starts from what is shown now, also in the middle of another way, and the way under way keeps the easing and duration it began with. A new easing or duration counts from the next change of value.",
    },
    {
      id: "ready-made",
      title: "For a number alone, use CountUp",
      text: "`CountUp` counts up when it comes into view, writes the number as the reader's language does and gives a screen reader the final value. This hook is for what follows a number: a bar, a needle, a slice of a chart.",
    },
    {
      id: "each-frame",
      title: "It renders in each frame",
      text: "Call it in a small component that draws only what follows the number, not at the top of a page. A tab that was away lands at the end at once.",
    },
  ],
  signature: "useTween(value: number, options?: UseTweenOptions): number",
  parameters: {
    value: {
      type: "number",
      description:
        "The number to lead to. The first render shows it at once; a change starts a way from what is shown now. A value that isn't finite is shown as it is.",
      required: true,
    },
    "options.duration": options.duration,
    "options.easing": options.easing,
    "options.jump": options.jump,
    "options.onDone": options.onDone,
  },
  returns: {
    type: "number",
    description:
      "The number shown now: the value at once on the first render and for a jump, and a number on its way between the two while a way is under way. It arrives exactly at the value.",
  },
  accessibility:
    'Hide the running number with `aria-hidden` and give a screen reader the final value in an element of its own, or keep that element a `role="status"` if the change needs to be said.',
  motion:
    "Counts a number over `duration` milliseconds with an ease-out by default. Reduced motion, `jump` and a duration of 0 go there at once.",
} as const satisfies Item;
