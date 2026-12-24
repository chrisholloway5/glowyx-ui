import type { UseDeadlineOptions, UseDeadlineReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDeadlineOptions> = {
  onExpire: {
    type: "() => void",
    description:
      "Called once for each deadline when it is over: at once when the page wakes up late, and after the first render when it was over before.",
  },
  tick: {
    type: "number | ((remaining: number) => number)",
    default: "1000",
    description:
      "How often remaining changes, in milliseconds, and so how often your component renders. A function gets what is left. At least 16.",
  },
};

const rows: PropDocs<UseDeadlineReturn> = {
  remaining: {
    type: "number | null",
    description:
      "What is left in milliseconds, rounded up to whole ticks, never below 0. null without a deadline, and on a server.",
  },
  expired: { type: "boolean", description: "true once the deadline is over." },
  paused: { type: "boolean", description: "true between pause and resume." },
  pause: { type: "() => void", description: "Stops the clock and keeps what is left." },
  resume: {
    type: "() => void",
    description: "Goes on with what was left: the deadline moves on by the length of the pause.",
  },
};

export default {
  kind: "hook",
  id: "use-deadline",
  title: "useDeadline",
  description: "Counts down to a moment in time, right even after the computer has slept.",
  category: "hooks",
  keywords: ["countdown", "timer", "expire", "time left", "session timeout", "pause"],
  imports: ["useDeadline"],
  usage:
    'export function Offer({ endsAt }: { endsAt: Date }) {\n  const { remaining, expired } = useDeadline(endsAt);\n\n  if (expired) return <p>The offer has ended.</p>;\n  return <p>Ends in {remaining === null ? "a moment" : remaining / 1000 + " seconds"}</p>;\n}',
  clientUsage: true,
  examples: ["use-deadline-basic"],
  exampleTitles: { "use-deadline-basic": "Ten seconds, with a pause" },
  notes: [
    {
      id: "keep-the-moment",
      title: "Keep the moment",
      text: "The deadline is a moment, not a length. Take it from your server, or set it in state when something happens. `useDeadline(Date.now() + 10_000)` written in the render is a new deadline each time, and never ends.",
      code: "const [deadline, setDeadline] = useState<number | null>(null);\nconst { remaining } = useDeadline(deadline);\n\n<Button onClick={() => setDeadline(Date.now() + 10_000)}>Start</Button>",
    },
    {
      id: "fewer-renders",
      title: "A calm start and an exact end",
      text: "Give `tick` a function to change once a minute while there is time, and once a second in the last two minutes.",
      code: "const { remaining } = useDeadline(endsAt, {\n  tick: (left) => (left > 120_000 ? 60_000 : 1000),\n});",
    },
    {
      id: "clock",
      title: "Sleep, and clocks that change",
      text: "What is left is worked out from the time of day at every tick, and when the page is shown again or gets focus. A clock that is set back doesn't make it grow. A page that is asleep can't call `onExpire`: it does so when it wakes up, so let your server decide what has expired.",
    },
    {
      id: "server",
      title: "On a server",
      text: "`remaining` is null until the page is hydrated, because the server's clock and the reader's differ. Draw something for that moment.",
    },
  ],
  signature:
    "useDeadline(deadline: number | Date | null, options?: UseDeadlineOptions): UseDeadlineReturn",
  parameters: {
    deadline: {
      type: "number | Date | null",
      description:
        "The moment it ends, as a Date or a time stamp in milliseconds. null, or an invalid date, counts nothing. Another moment starts over, and ends a pause.",
    },
    "options.onExpire": options.onExpire,
    "options.tick": options.tick,
  },
  returns: { type: "UseDeadlineReturn", description: "What is left, and a pause.", rows },
  accessibility:
    'Put `role="timer"` on the time, which screen readers don\'t read out by themselves, and say it in a status at a few marks only. Where a time limit matters, let people extend it.',
} as const satisfies Item;
