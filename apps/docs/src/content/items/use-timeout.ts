import type { UseTimeoutReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<UseTimeoutReturn> = {
  start: {
    type: "(delay?: number) => void",
    description:
      "Begins, or begins again, with the hook's delay or with one of its own in milliseconds. After the component has gone it does nothing.",
  },
  clear: { type: "() => void", description: "Ends it without a call." },
};

export default {
  kind: "hook",
  id: "use-timeout",
  title: "useTimeout",
  description: "Runs something once after a while, unless the component goes away first.",
  category: "hooks",
  keywords: ["setTimeout", "timer", "delay", "auto dismiss", "clearTimeout"],
  imports: ["Button", "useTimeout"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function SendButton({ onSend }: { onSend: () => void }) {
  const [sent, setSent] = useState(false);
  const { start } = useTimeout(() => setSent(false), null);

  function send() {
    onSend();
    setSent(true);
    start(2000);
  }

  return <Button onClick={send}>{sent ? "Sent" : "Send"}</Button>;
}`,
  clientUsage: true,
  examples: ["use-timeout-basic", "use-timeout-start"],
  exampleTitles: {
    "use-timeout-basic": "A note that leaves after five seconds",
    "use-timeout-start": "A button that says Sent for a while",
  },
  notes: [
    {
      id: "when-it-begins",
      title: "When the time begins",
      text: "With a number it begins when the component mounts, and anew when the number changes. Another render doesn't disturb it, and it always runs the newest callback. With `null` nothing runs until you call `start`. There is one timer: a second `start` takes the place of the first.",
    },
    {
      id: "hold",
      title: "Holding the time",
      text: "Pass `null` while it has to wait. When the number comes back, the whole time begins again.",
      code: "useTimeout(hide, held ? null : 5000);",
    },
    {
      id: "odd-numbers",
      title: "Very long, negative and missing times",
      text: "Browsers can't wait longer than 24.8 days and would run at once: here it waits. A negative number counts as 0, and 0 runs after the current task. `NaN` runs nothing and warns in development.",
    },
    {
      id: "others",
      title: "Other jobs with time",
      text: "To show how much time is left, or to stop at a moment on the clock, take `useDeadline`. For a spinner that mustn't flicker, take `useSteadyPending`.",
    },
  ],
  signature: "useTimeout(callback: () => void, delay: number | null): UseTimeoutReturn",
  parameters: {
    callback: {
      type: "() => void",
      description: "What to run. It may be another function in every render.",
    },
    delay: {
      type: "number | null",
      description: "The time in milliseconds. null waits for start, and ends a time that runs.",
    },
  },
  returns: {
    type: "UseTimeoutReturn",
    description: "Two functions that are the same in every render.",
    rows,
  },
  accessibility:
    "A message that leaves by itself is lost to people who read slowly or look elsewhere. Let the pointer and the focus hold it, as the first example does, and never let an error leave by itself.",
} as const satisfies Item;
