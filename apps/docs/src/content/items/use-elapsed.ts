import type { UseElapsedOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseElapsedOptions> = {
  endedAt: {
    type: "string | number | Date | null",
    description:
      "When it ended. The answer is then the exact length, no timer runs, and a server has it too.",
  },
  running: {
    type: "boolean",
    default: "true",
    description:
      "Whether it still goes on. false keeps the time of that moment. Pass endedAt as well when you know it.",
  },
};

export default {
  kind: "hook",
  id: "use-elapsed",
  title: "useElapsed",
  description: "Counts the time since a moment, once a second, and stops when the work does.",
  category: "hooks",
  keywords: ["stopwatch", "timer", "duration", "count up", "elapsed time", "run time", "seconds"],
  imports: ["formatElapsed", "useElapsed"],
  usage:
    'export function RunTime({ startedAt, endedAt }: { startedAt: string; endedAt?: string }) {\n  const ms = useElapsed(startedAt, { endedAt });\n\n  return <span className="tabular-nums">{formatElapsed(ms)}</span>;\n}',
  clientUsage: true,
  examples: ["use-elapsed-stopwatch"],
  exampleTitles: { "use-elapsed-stopwatch": "A run, while it works and after it" },
  notes: [
    {
      id: "end",
      title: "The end",
      text: "Pass `endedAt` once your server says when the work ended. With `running: false` alone, the hook keeps the time it had when it stopped. Somebody who opens the page later wasn't there, so for them it is `null`: a length that is made up would be worse than none.",
      code: 'const ms = useElapsed(run.startedAt, {\n  endedAt: run.endedAt,\n  running: run.status === "running",\n});',
    },
    {
      id: "writing",
      title: "Writing it",
      text: "The hook gives milliseconds, as of the last full second. `formatElapsed` writes them short, and with `long` in the words that a screen reader should get. It writes a dash for `null`.",
      code: 'formatElapsed(72_000); // "1m 12s"\nformatElapsed(72_000, { long: true }); // "1 minute 12 seconds"\nformatElapsed(null); // "—"',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server's clock isn't the reader's, so the answer is `null` there and until the page is hydrated. Keep the room it will need, or the line moves. A run that has ended has its length at once.",
    },
    {
      id: "one-timer",
      title: "One timer for the page",
      text: "All runs on a page share one timer, which rests in a hidden tab. The time is measured from the start and never added up, so it is right as soon as the tab is seen again or the computer wakes up.",
    },
    {
      id: "down",
      title: "Counting down",
      text: "For the time left until a moment, take `useDeadline`: it tells you when the time is up.",
    },
  ],
  signature:
    "useElapsed(startedAt: string | number | Date | null | undefined, options?: UseElapsedOptions): number | null",
  parameters: {
    startedAt: {
      type: "string | number | Date | null",
      description:
        "When it started: a Date, milliseconds since 1970, or an ISO text with its zone, such as 2026-12-24T14:30:00Z. null while there is no start yet. One that is still to come gives 0.",
    },
    "options.endedAt": options.endedAt,
    "options.running": options.running,
  },
  returns: {
    type: "number | null",
    description:
      "Milliseconds since the start. null without a start, on a server and until the page is hydrated, unless there is an endedAt.",
  },
  accessibility:
    "The figures change every second, so keep them out of a live region: a screen reader would read nothing else. Say that the work has ended instead, once.",
} as const satisfies Item;
