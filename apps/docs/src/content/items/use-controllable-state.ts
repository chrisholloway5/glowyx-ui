import type { ControllableStateOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<ControllableStateOptions<unknown>> = {
  value: {
    type: "T",
    description:
      "The value, when the owner holds it. undefined leaves it to the component; null is a value.",
  },
  defaultValue: {
    type: "T | (() => T)",
    description:
      "Required. What the component begins with when it holds the value itself, or a function that makes it. Another one later does nothing.",
  },
  onValueChange: {
    type: "(value: T, ...details: Details) => void",
    description:
      "Called once in the event that asks for another value, not when the value stays the same.",
  },
  name: {
    type: "string",
    default: '"value"',
    description: "What your component calls the value, for the warning in development.",
  },
};

export default {
  kind: "hook",
  id: "use-controllable-state",
  title: "useControllableState",
  description: "State that a component keeps itself, or leaves to its owner, with one line.",
  category: "hooks",
  keywords: ["controlled", "uncontrolled", "defaultValue", "onValueChange", "useControlled"],
  imports: ["useControllableState"],
  usage: `interface DisclosureProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Disclosure(props: DisclosureProps) {
  const [open, setOpen] = useControllableState({
    value: props.open,
    defaultValue: props.defaultOpen ?? false,
    onValueChange: props.onOpenChange,
    name: "open",
  });

  return (
    <button type="button" aria-expanded={open} onClick={() => setOpen((last) => !last)}>
      Details
    </button>
  );
}`,
  clientUsage: true,
  examples: ["use-controllable-state-basic", "use-controllable-state-refuse"],
  exampleTitles: {
    "use-controllable-state-basic": "With its own state, and with the page's",
    "use-controllable-state-refuse": "An owner who refuses",
  },
  notes: [
    {
      id: "null-is-a-value",
      title: "Empty is null",
      text: "`undefined` means that nobody holds the value, as in React's own inputs. So an empty value is `null`. A `value` that is undefined while it loads and comes later changes hands in between: that warns once in development, with the `name` you gave.",
    },
    {
      id: "details",
      title: "Handing on the event",
      text: "What you give the setter after the value goes to `onValueChange`, and its type is checked. The library's own controls hand on the reason and the event like this.",
      code: `const [value, setValue] = useControllableState<string, [event: React.MouseEvent]>({
  value: props.value,
  defaultValue: "all",
  onValueChange: props.onValueChange,
});

<button type="button" onClick={(event) => setValue("new", event)}>New</button>`,
    },
    {
      id: "in-the-event",
      title: "In events, not while rendering",
      text: "Call the setter in events and effects. `onValueChange` runs in the same event, once, in StrictMode too. Two function updates in one event add up, also when the owner holds the value and hasn't rendered yet.",
    },
    {
      id: "functions",
      title: "A value that is a function",
      text: "As with `useState`, a function is called to get the value. To keep a function itself, wrap it: `setValue(() => format)`.",
    },
    {
      id: "reset",
      title: "When a form is reset",
      text: "The browser resets its own inputs and knows nothing of your state. Listen for the form's `reset` and set the default again, or give the control a new `key`.",
    },
  ],
  signature:
    "useControllableState<T, Details extends unknown[] = []>(options: ControllableStateOptions<T, Details>): [value: T, setValue: (next: T | ((last: T) => T), ...details: Details) => void]",
  parameters: {
    "options.value": options.value,
    "options.defaultValue": options.defaultValue,
    "options.onValueChange": options.onValueChange,
    "options.name": options.name,
  },
  returns: {
    type: "[value: T, setValue: (next: T | ((last: T) => T), ...details: Details) => void]",
    description:
      "The value to show, and a function that asks for another. It takes a value or a function of the last one, and is the same in every render.",
  },
  accessibility:
    'When an owner refuses a change, the control keeps the old value. Say why beside it, in an element with `role="status"` that is there from the start.',
} as const satisfies Item;
