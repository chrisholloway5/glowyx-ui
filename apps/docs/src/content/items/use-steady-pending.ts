import type { UseSteadyPendingOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseSteadyPendingOptions> = {
  delay: {
    type: "number",
    default: "200",
    description: "How long pending has to last before the answer turns true, in milliseconds.",
  },
  minimum: {
    type: "number",
    default: "400",
    description: "How long the answer stays true at least, in milliseconds.",
  },
};

export default {
  kind: "hook",
  id: "use-steady-pending",
  title: "useSteadyPending",
  description: "Turns a loading flag into one that never flickers: it waits, then stays a moment.",
  category: "hooks",
  keywords: ["loading", "spinner delay", "flicker", "pending", "debounce loading", "skeleton"],
  imports: ["Spinner", "useSteadyPending"],
  usageImports: [{ from: "react", names: ["type ReactNode"] }],
  usage:
    "export function Orders({ pending, children }: { pending: boolean; children: ReactNode }) {\n  const visible = useSteadyPending(pending);\n\n  return <div aria-busy={pending}>{visible ? <Spinner /> : children}</div>;\n}",
  clientUsage: true,
  examples: ["use-steady-pending-basic"],
  exampleTitles: { "use-steady-pending-basic": "Three answers of different speed" },
  notes: [
    {
      id: "no-wait",
      title: "Without a wait",
      text: "`delay: 0` shows it at once and `minimum: 0` hides it at once, both in the same render. A new `delay` counts from the next wait on. A server's HTML has the indicator only with `delay: 0`: pass that where a page starts out loading.",
    },
  ],
  signature: "useSteadyPending(pending: boolean, options?: UseSteadyPendingOptions): boolean",
  parameters: {
    pending: { type: "boolean", description: "Whether something is loading right now." },
    "options.delay": options.delay,
    "options.minimum": options.minimum,
  },
  returns: {
    type: "boolean",
    description:
      "Whether to show the loading indicator. A wait shorter than delay never turns it on, and a second wait during the minimum leaves no gap.",
  },
  accessibility:
    "Tie `aria-busy` to `pending`, not to the answer: assistive technology may know at once, only the picture waits.",
} as const satisfies Item;
