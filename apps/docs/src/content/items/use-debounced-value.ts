import type { UseDebouncedValueOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDebouncedValueOptions<unknown>> = {
  maxWait: {
    type: "number",
    description:
      "Takes the newest value over at least this often while it keeps changing, in milliseconds. Without it, a value that never rests never arrives.",
  },
  isEqual: {
    type: "(a: T, b: T) => boolean",
    default: "Object.is",
    description:
      "Whether two values are the same, for objects and lists that are made anew in each render.",
  },
};

export default {
  kind: "hook",
  id: "use-debounced-value",
  title: "useDebouncedValue",
  description: "A value that follows another once it has been quiet for a while.",
  category: "hooks",
  keywords: ["useDebounce", "debounce", "search as you type", "delay", "autocomplete", "wait"],
  imports: ["Input", "useDebouncedValue"],
  usageImports: [{ from: "react", names: ["useEffect", "useState"] }],
  usage: `export function Search({ onSearch }: { onSearch: (query: string) => void }) {
  const [text, setText] = useState("");
  const query = useDebouncedValue(text, 300);

  useEffect(() => onSearch(query), [query, onSearch]);

  return <Input aria-label="Search" value={text} onChange={(e) => setText(e.target.value)} />;
}`,
  clientUsage: true,
  examples: ["use-debounced-value-basic", "use-debounced-value-clear"],
  exampleTitles: {
    "use-debounced-value-basic": "Search as you type",
    "use-debounced-value-clear": "An empty field takes effect at once",
  },
  notes: [
    {
      id: "waiting",
      title: "While it waits",
      text: "The field keeps `text`, the request uses `query`, and `text !== query` tells that something is on its way. The hook doesn't cancel requests: give each one an `AbortSignal`, as the first example does, or a slow old answer may arrive after the new one.",
    },
    {
      id: "delay-by-value",
      title: "A delay for some values only",
      text: "`delay` can be a function of the value. Where it returns 0 the value is taken over in the same render, so a cleared field doesn't show old results for a moment.",
      code: 'const query = useDebouncedValue(text, (text) => (text === "" ? 0 : 300));',
    },
    {
      id: "objects",
      title: "Objects and lists",
      text: "An object written in the render is another one each time, so its wait would start again at every render. Pass `isEqual`, or keep the object with `useMemo`. In development a warning tells you.",
      code: "const filter = useDebouncedValue({ city, guests }, 300, {\n  isEqual: (a, b) => a.city === b.city && a.guests === b.guests,\n});",
    },
    {
      id: "which-one",
      title: "Which one?",
      text: "To delay a call and not a value, take `useDebouncedCallback`. For a long list that is slow to draw and needs no server, React's own `useDeferredValue` is better: it waits only as long as the computer needs.",
    },
  ],
  signature:
    "useDebouncedValue<T>(value: T, delay: number | ((value: T) => number), options?: UseDebouncedValueOptions<T>): T",
  parameters: {
    value: { type: "T", description: "The value that changes often." },
    delay: {
      type: "number | ((value: T) => number)",
      description:
        "How long the value has to stay the same, in milliseconds, or a function that says so for each value. 0 takes it over in the same render. A new delay counts for the change in progress too.",
    },
    "options.maxWait": options.maxWait,
    "options.isEqual": options.isEqual,
  },
  returns: {
    type: "T",
    description:
      "The last value that rested. The first one is there at once, on a server too. A value that goes away and comes back in time changes nothing.",
  },
  accessibility:
    'Announce the number of results after the pause, not at each key: a `role="status"` that follows the debounced value does.',
} as const satisfies Item;
