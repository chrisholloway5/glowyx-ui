import type { UseIntervalOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseIntervalOptions> = {
  immediate: {
    type: "boolean",
    default: "false",
    description:
      "Also call once at the start, and whenever a stopped interval starts again. Another delay isn't a start.",
  },
  whenHidden: {
    type: '"run" | "pause"',
    default: '"run"',
    description:
      '"pause" rests while the tab is hidden, and calls at once on the way back if a turn was missed.',
  },
};

export default {
  kind: "hook",
  id: "use-interval",
  title: "useInterval",
  description: "Repeats something at a steady pace, and rests when you want it to.",
  category: "hooks",
  keywords: ["setInterval", "polling", "poll", "repeat", "timer", "refresh", "refetch"],
  imports: ["useInterval"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function Queue({ load }: { load: () => Promise<number> }) {
  const [people, setPeople] = useState<number | null>(null);

  useInterval(async () => setPeople(await load()), 10_000, {
    immediate: true,
    whenHidden: "pause",
  });

  return <p>{people === null ? "Loading" : people + " people before you"}</p>;
}`,
  clientUsage: true,
  examples: ["use-interval-basic", "use-interval-pause", "use-interval-hidden"],
  exampleTitles: {
    "use-interval-basic": "Ask a server, one request at a time",
    "use-interval-pause": "A switch that stops it",
    "use-interval-hidden": "Rest in a hidden tab",
  },
  notes: [
    {
      id: "promises",
      title: "One at a time",
      text: "Return the promise of your request, as an `async` function does, and the next call waits until it has settled. The delay counts from start to start, and from the end when an answer took longer than that. A promise that never settles stops the pace, so give requests a time limit.",
      code: 'useInterval(async () => {\n  const answer = await fetch("/api/jobs", { signal: AbortSignal.timeout(8000) });\n  setJobs(await answer.json());\n}, 10_000);',
    },
    {
      id: "errors",
      title: "Errors",
      text: "The pace goes on after an error, which reaches the console like any other. Catch it in the callback to show it, or to ask less often: another `delay` starts a new turn from then on.",
    },
    {
      id: "not-a-clock",
      title: "It isn't a clock",
      text: "Browsers slow hidden tabs to one call a second or a minute, and a sleeping computer skips calls. So never count time by adding one in each turn. `useDeadline` counts down and stays right.",
    },
    {
      id: "nothing",
      title: "Delays that don't run",
      text: "`null` stops it. So does a delay of 0 or less, with a warning in development, since a loop without a rest is never meant.",
    },
  ],
  signature:
    "useInterval(callback: () => unknown, delay: number | null, options?: UseIntervalOptions): void",
  parameters: {
    callback: {
      type: "() => unknown",
      description:
        "What to call. It may be another function in every render: the newest one runs, and the time doesn't start anew. If it returns a promise, the next call waits for it.",
    },
    delay: {
      type: "number | null",
      description:
        "The time from one start to the next, in milliseconds. null stops it, and a number starts it again.",
    },
    "options.immediate": options.immediate,
    "options.whenHidden": options.whenHidden,
  },
  returns: { type: "void", description: "Nothing. To stop it, pass null as the delay." },
  accessibility:
    "What changes by itself for more than five seconds needs a way to pause it (WCAG 2.2.2), as the second example has. Don't announce each turn, only what matters.",
} as const satisfies Item;
