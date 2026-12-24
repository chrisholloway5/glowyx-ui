import type { UseNowOptions, UseTodayOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseNowOptions> = {
  every: {
    type: '"second" | "minute" | "hour" | "day" | ((now: number) => number)',
    default: '"minute"',
    description:
      "How often the time is needed: at each full second, minute or hour, or at the reader's midnight. A function gets the time and says how many milliseconds later it is needed again.",
  },
  now: {
    type: "string | number | Date | null",
    description:
      "The time on the server, for its HTML and until the page is hydrated. A text needs its zone, as in 2026-12-24T14:30:00Z.",
  },
  paused: {
    type: "boolean",
    default: "false",
    description: "Keeps the time it has. With now from the start, it keeps that one.",
  },
};

const todayOptions: PropDocs<UseTodayOptions> = {
  timeZone: {
    type: "string",
    description:
      "For useToday: where it is today, such as Europe/Berlin. Without it, where the reader is, and UTC until the page is hydrated.",
  },
  now: options.now,
};

export default {
  kind: "hook",
  id: "use-now",
  title: "useNow",
  description:
    "The current time and the current day, ticking only as often as needed, safe on a server.",
  category: "hooks",
  keywords: ["clock", "today", "current time", "useToday", "midnight", "live", "tick", "hydration"],
  imports: ["useNow", "useToday"],
  usage:
    'export function Clock() {\n  const now = useNow();\n\n  if (now === null) return <span>--:--</span>;\n  return (\n    <time dateTime={new Date(now).toISOString()}>\n      {new Date(now).toLocaleTimeString("en-GB", { timeStyle: "short" })}\n    </time>\n  );\n}',
  clientUsage: true,
  examples: ["use-now-clock", "use-now-today"],
  exampleTitles: {
    "use-now-clock": "The time in three offices",
    "use-now-today": "A week that marks its present day",
  },
  notes: [
    {
      id: "today",
      title: "Today",
      text: "`useToday` gives the day as text, and a new one at midnight: a page left open overnight is right in the morning, also after a day of 23 or 25 hours. Compare it with your own days as texts.",
      code: 'const today = useToday({ timeZone: "Europe/Berlin" }); // "2026-12-24"\nconst isLate = today !== null && task.due < today;',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server's time is never the reader's, and a page exported last week knows last week's. So both hooks give null until the page is hydrated: draw something of the same width for that moment. If your server renders each request, pass its time as `now` and the first paint has it already. Give useToday the time zone too, or it takes UTC there.",
      code: "// In a server component\n<Clock now={Date.now()} />\n\n// In Clock\nconst time = useNow({ now });",
    },
    {
      id: "one-timer",
      title: "One timer for the page",
      text: "All pieces share one timer, which aims at the next full second or minute, so a table of 500 times changes in one go. It rests in a hidden tab, and the time is right again as soon as the tab is seen or the computer wakes up.",
    },
    {
      id: "own-rhythm",
      title: "Only when the text changes",
      text: "Give `every` a function when you know how long a text stays true. This one looks each second in the first minute, each minute in the first hour, and each hour after that.",
      code: "const now = useNow({\n  every: (time) => {\n    const age = time - sentAt;\n    return age < 60_000 ? 1000 : age < 3_600_000 ? 60_000 : 3_600_000;\n  },\n});",
    },
    {
      id: "deadlines",
      title: "Counting down",
      text: "For the time left until a moment, take useDeadline: it can be paused, and tells you when the time is up.",
    },
  ],
  signature:
    "useNow(options?: UseNowOptions): number | null\nuseToday(options?: UseTodayOptions): string | null",
  parameters: {
    "options.every": options.every,
    "options.now": options.now,
    "options.paused": options.paused,
    "options.timeZone": todayOptions.timeZone,
  },
  returns: {
    type: "number | null",
    description:
      "The time in milliseconds since 1970, as of the last tick. useToday gives a text such as 2026-12-24. Both are null on a server and until the page is hydrated, unless you pass now.",
  },
  accessibility:
    "Don't put a time that ticks in a live region: a screen reader would read it out at each tick. Use a `time` element, and let people find it.",
} as const satisfies Item;
