import type { UseLoadOptions, UseLoadReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseLoadOptions<unknown>> = {
  initial: {
    type: "T",
    description: "What data is while nothing has been loaded.",
  },
  keepPrevious: {
    type: "boolean",
    default: "true",
    description: "Leaves the data of the key before in place while a new one loads.",
  },
  freshFor: {
    type: "number",
    default: "0",
    description:
      "For how many milliseconds an answer is good enough for a part that comes later, without a new request. While another part with the key is there, it is for a second at least.",
  },
  again: {
    type: "{ onFocus?: boolean; every?: number }",
    description:
      "Loads again when the window is come back to, or every so many milliseconds while the page is visible.",
  },
  tries: {
    type: "number",
    default: "0",
    description: "How many more times to try after a failure.",
  },
};

const rows: PropDocs<UseLoadReturn<unknown>> = {
  data: {
    type: "T | undefined",
    description: "What was loaded, the old value while the new one comes, or initial.",
  },
  error: {
    type: "unknown",
    description: 'What load threw, while status is "error".',
  },
  status: {
    type: '"idle" | "loading" | "success" | "error"',
    description: "idle while the key is null or after stop.",
  },
  isStale: {
    type: "boolean",
    description: "Whether data is older than what was asked for.",
  },
  reload: {
    type: "() => Promise<void>",
    description:
      "Loads again for every part with this key. Resolves when that has ended, well or not.",
  },
  stop: {
    type: "() => void",
    description: "Ends the request, for every part with this key.",
  },
  set: {
    type: "(next: T | ((old) => T)) => void",
    description: "Puts data in place of what was loaded. An answer on its way no longer counts.",
  },
};

export default {
  kind: "hook",
  id: "use-load",
  title: "useLoad",
  description: "Loads something by a key: the old value meanwhile, a stop and another try.",
  category: "hooks",
  keywords: [
    "data fetching",
    "async data",
    "stale while revalidate",
    "request dedupe",
    "refetch on focus",
    "polling",
  ],
  imports: ["Button", "useLoad"],
  usage:
    'export function Team() {\n  const { data, status, reload } = useLoad("team", async ({ signal }) => {\n    const answer = await fetch("/api/team", { signal });\n    if (!answer.ok) throw new Error("The team could not be loaded");\n    return (await answer.json()) as string[];\n  });\n\n  return (\n    <div aria-busy={status === "loading"}>\n      <p>{data?.join(", ")}</p>\n      <Button onClick={() => void reload()}>Load again</Button>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-load-basic", "use-load-key", "use-load-shared"],
  exampleTitles: {
    "use-load-key": "A key that changes",
    "use-load-shared": "Two parts, one request",
  },
  notes: [
    {
      id: "key",
      title: "The key is all that starts it",
      text: "A new load function starts nothing, so it may stand in the render. Put into the key whatever the answer depends on, such as `order:42`, and the account where people can change it. Parts with one key share one request and one answer, so two different loads need two keys.",
    },
    {
      id: "fails",
      title: "load has to reject",
      text: "fetch doesn't by itself when the server answers with an error. tries repeats a failure with growing pauses.",
    },
    {
      id: "package",
      title: "When to take a package for data",
      text: "It keeps nothing for later than freshFor, knows no windows of time and can't mark many keys as old at once. Where an app needs that, take a data library or your framework's loader.",
    },
    {
      id: "server",
      title: "On a server",
      text: "Nothing is loaded and nothing is kept there: the first HTML shows initial, and status is loading.",
    },
  ],
  signature:
    "useLoad<T>(key: string | null, load: (request: UseLoadRequest) => Promise<T> | T, options?: UseLoadOptions<T>): UseLoadReturn<T>",
  parameters: {
    key: { type: "string | null", description: "What is loaded. null loads nothing." },
    load: {
      type: "({ key, signal }) => Promise<T> | T",
      description: "Asks for it. Hand signal to fetch.",
    },
    "options.initial": options.initial,
    "options.keepPrevious": options.keepPrevious,
    "options.freshFor": options.freshFor,
    "options.again": options.again,
    "options.tries": options.tries,
  },
  returns: {
    type: "UseLoadReturn<T>",
    description: "The data, how it stands, and three ways to act on it.",
    rows,
  },
  accessibility:
    "The hook draws nothing. Put aria-busy on the part that loads, and say in a live region that it loads or that it failed.",
} as const satisfies Item;
