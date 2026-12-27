import type { UseHoldRepeatOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseHoldRepeatOptions> = {
  delay: {
    type: "number",
    default: "400",
    description: "How long the button must be held before it starts repeating, in milliseconds.",
  },
  every: {
    type: "number",
    default: "120",
    description:
      "The first pause between two runs, in milliseconds. Each one after it is a tenth shorter.",
  },
  fastest: {
    type: "number",
    default: "30",
    description: "The shortest pause between two runs, in milliseconds.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing runs, and a press that is going on ends at once.",
  },
};

export default {
  kind: "hook",
  id: "use-hold-repeat",
  title: "useHoldRepeat",
  description: "Repeats an action while a button is held, slowly at first and then faster.",
  category: "hooks",
  keywords: [
    "press and hold",
    "auto repeat button",
    "long press repeat",
    "number stepper",
    "quantity buttons",
    "hold to scroll",
  ],
  imports: ["Button", "useHoldRepeat"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Guests() {
  const [guests, setGuests] = useState(4);
  const more = useHoldRepeat(() => {
    if (guests === 40) return false;
    setGuests(guests + 1);
  });

  return <Button {...more}>One more than {guests}</Button>;
}`,
  clientUsage: true,
  examples: ["use-hold-repeat-basic", "use-hold-repeat-pan"],
  exampleTitles: {
    "use-hold-repeat-basic": "Count up and down between two limits",
    "use-hold-repeat-pan": "Move along a row, further the longer it is held",
  },
  notes: [
    {
      id: "click",
      title: "A press is a click",
      text: "Pressed for a moment, the action runs once, with the button's click. So Enter, Space, a screen reader and voice control work as on any button, and a finger that only wanted to scroll sets nothing off. The click that ends a hold isn't one more.",
    },
    {
      id: "limits",
      title: "At the limit",
      text: "Return `false` and it runs no more until the next press. Don't disable the button there: one that is disabled while it has the focus loses it, and people with a keyboard start again from the top of the page.",
    },
    {
      id: "own",
      title: "With handlers of your own",
      text: "It returns `onPointerDown`, `onClick`, `onContextMenu` and `style`. If the button has one of these already, call both.",
    },
  ],
  signature:
    "useHoldRepeat(action: (count: number) => unknown, options?: UseHoldRepeatOptions): UseHoldRepeatReturn",
  parameters: {
    action: {
      type: "(count: number) => unknown",
      description:
        "What to do. It gets how often it has run in this press, from 1, and ends the repeating with `false`. The newest one runs, so it may use your state.",
    },
    ...options,
  },
  returns: {
    type: "UseHoldRepeatReturn",
    description: "Props for the button: `onPointerDown`, `onClick`, `onContextMenu` and `style`.",
  },
  accessibility:
    "Nobody has to hold: each press is a step too. Give the button a name that says what one step does. Say the new value once it has come to rest, not at each step. For a number people may want to type, use a Number Field.",
} as const satisfies Item;
