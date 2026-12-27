import type { UseSteadyValueOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSteadyValueOptions<unknown>> = {
  equal: {
    type: "(a: T, b: T) => boolean",
    default: "sameContent",
    description: "Says whether two values have the same content.",
  },
  depth: {
    type: "number",
    default: "5",
    description: "How many levels of objects are looked into. Deeper down they must be the same.",
  },
};

export default {
  kind: "hook",
  id: "use-steady-value",
  title: "useSteadyValue",
  description: "Hands out the same object while its content is the same, so nothing runs again.",
  category: "hooks",
  keywords: ["deep compare", "stable object", "memo by content", "effect runs again", "deep equal"],
  imports: ["useSteadyValue"],
  usageImports: [{ from: "react", names: ["useEffect"] }],
  usage: `export function Results({ page, sort }: { page: number; sort: string[] }) {
  const query = useSteadyValue({ page, sort });

  useEffect(() => {
    document.title = \`Page \${query.page}, by \${query.sort.join(", ")}\`;
  }, [query]);

  return <p>Page {query.page}</p>;
}`,
  clientUsage: true,
  examples: ["use-steady-value-basic", "use-steady-value-effect"],
  exampleTitles: {
    "use-steady-value-basic": "The same object after a new draw",
    "use-steady-value-effect": "A search that runs only for a new question",
  },
  notes: [
    {
      id: "what",
      title: "What is looked into",
      text: "Plain objects, lists, dates, maps and sets, as deep as `depth`. A class instance, a function, an element and the members of a set have to be the very same. `NaN` is `NaN`, and `-0` isn't `0`. `sameContent` does the same on its own.",
    },
    {
      id: "functions",
      title: "Functions and elements inside",
      text: "A function or an element that is made at each draw never equals the one before, so the object is new every time. In development the hook warns once. Keep such a function with `useStableCallback`, and an element with `useMemo`.",
    },
    {
      id: "change",
      title: "Change by making a new one",
      text: "Nothing is copied or frozen. An object that is changed in place is still the same object, and nothing hears of the change.",
    },
    {
      id: "cost",
      title: "What it costs",
      text: "Every draw compares. For large data, pass your own `equal`, such as one that looks at a version. In development it warns once when comparisons take more than 1 ms time after time.",
    },
  ],
  signature: "useSteadyValue<T>(value: T, options?: UseSteadyValueOptions<T>): T",
  parameters: {
    value: { type: "T", description: "The value of this draw." },
    "options.equal": options.equal,
    "options.depth": options.depth,
  },
  returns: {
    type: "T",
    description: "The value that was handed out before, as long as this one has the same content.",
  },
  accessibility:
    "It draws nothing. It only spares work, so that what is on the page isn't made again while somebody reads it or types in it.",
} as const satisfies Item;
