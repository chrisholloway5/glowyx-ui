import type { UsePreviousOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePreviousOptions<unknown>> = {
  initial: {
    type: "T",
    default: "undefined",
    description: "What is returned until the value changes for the first time.",
  },
  isEqual: {
    type: "(a: T, b: T) => boolean",
    default: "Object.is",
    description:
      "Whether two values count as the same. Needed for objects and lists made anew in each render. Of several equal ones the first is kept.",
  },
};

export default {
  kind: "hook",
  id: "use-previous",
  title: "usePrevious",
  description: "The value a prop or state had before its last change.",
  category: "hooks",
  keywords: [
    "previous value",
    "previous props",
    "previous state",
    "last value",
    "old value",
    "compare props",
    "direction of a change",
    "too many re-renders",
  ],
  imports: ["usePrevious"],
  usage: `export function Temperature({ degrees }: { degrees: number }) {
  const before = usePrevious(degrees);

  return (
    <p>
      {degrees}° {before !== undefined && <small>was {before}°</small>}
    </p>
  );
}`,
  clientUsage: true,
  examples: ["use-previous-basic", "use-previous-direction"],
  exampleTitles: {
    "use-previous-basic": "A price with its old value",
    "use-previous-direction": "Slide forward or back",
  },
  notes: [
    {
      id: "last-change",
      title: "The last change, not the last render",
      text: "The usual version of this hook keeps the value in a ref and returns what it was in the last render. Any render in between makes old and new equal, and an arrow for up or down vanishes for no visible reason. This one goes by changes: from 1 to 2 and back to 1, it says 2, however often the component renders.",
    },
    {
      id: "new-objects",
      title: "Objects and lists: too many re-renders",
      text: 'An object written in the render is a new one each time. It then counts as a change in every render, and React stops with "Too many re-renders". Follow a text or a number in it instead, or say with `isEqual` when two are the same. Of several equal ones the hook keeps the first, so compare every part you want to read later. Objects from state or props that stay the same between renders need neither.',
      code: "// The simplest: follow the part that matters\nconst beforeId = usePrevious(user.id);\n\nconst before = usePrevious(\n  { from, to },\n  { isEqual: (a, b) => a.from === b.from && a.to === b.to },\n);",
    },
    {
      id: "do-something",
      title: "To do something when a value changes",
      text: "Do it in the event that changes the value, where you know the old one and the new. This hook is for what you show.",
    },
    {
      id: "memory",
      title: "Large values",
      text: "The old value stays in memory as long as the component does. Of a long list, follow its length or an id.",
    },
  ],
  signature: "usePrevious<T>(value: T, options?: UsePreviousOptions<T>): T | undefined",
  parameters: {
    value: {
      type: "T",
      description: "The value to follow. A function is kept as it is, and not called.",
    },
    "options.initial": options.initial,
    "options.isEqual": options.isEqual,
  },
  returns: {
    type: "T | undefined",
    description:
      "The value before the last change. Until there is one, and on a server, it is initial. With an initial value the type leaves undefined out.",
  },
  accessibility:
    'An arrow or a colour for up and down says nothing to people who can\'t see it. Put it in words too, such as "Up from €40".',
} as const satisfies Item;
