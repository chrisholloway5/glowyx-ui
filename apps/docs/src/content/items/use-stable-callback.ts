import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-stable-callback",
  title: "useStableCallback",
  description: "A function that keeps its identity and still sees the newest props and state.",
  category: "hooks",
  keywords: [
    "useEvent",
    "useEffectEvent",
    "stale closure",
    "latest ref",
    "useCallback without dependencies",
    "event callback",
    "interval",
  ],
  imports: ["useStableCallback"],
  usageImports: [{ from: "react", names: ["useEffect", "useState"] }],
  usage: `export function SaveShortcut({ onSave }: { onSave: (text: string) => void }) {
  const [text, setText] = useState("");

  const save = useStableCallback((event: KeyboardEvent) => {
    if (!(event.ctrlKey || event.metaKey) || event.key !== "s") return;
    event.preventDefault();
    onSave(text);
  });

  useEffect(() => {
    window.addEventListener("keydown", save);
    return () => window.removeEventListener("keydown", save);
  }, [save]);

  return <textarea aria-label="Note" value={text} onChange={(e) => setText(e.target.value)} />;
}`,
  clientUsage: true,
  examples: ["use-stable-callback-basic", "use-stable-callback-prop"],
  exampleTitles: {
    "use-stable-callback-basic": "A timer that saves the newest text",
    "use-stable-callback-prop": "An optional callback in a hook of your own",
  },
  notes: [
    {
      id: "not-while-rendering",
      title: "Not while rendering",
      text: "Call the function in events, effects, timers and answers from a server. In the first render, and on a server, it throws. In later renders React offers no way to notice the mistake, and the answer comes from the render before.",
    },
    {
      id: "not-to-silence",
      title: "Not to silence the linter",
      text: "If the effect should run again when a value changes, that value belongs in its list. Here a new `room` has to open a new connection, and hiding it in a stable function would keep people in the old one:",
      code: `// Wrong: stays in the first room
const connect = useStableCallback(() => join(room));
useEffect(() => connect(), [connect]);

// Right: leaves the old room and joins the new one
useEffect(() => join(room), [room]);`,
    },
    {
      id: "effect-event",
      title: "useEffectEvent",
      text: "React 19.2 has `useEffectEvent` for functions that only your own effects call. Take that one there. It may not be handed to a child or to another hook, and this function may.",
    },
    {
      id: "after-unmount",
      title: "After the component is gone",
      text: "The function goes on working, so an answer that arrives late is still heard. Stop timers, listeners and requests in the clean-up of the effect that started them.",
    },
  ],
  signature:
    "useStableCallback<Args extends unknown[], R>(callback: ((...args: Args) => R) | undefined): (...args: Args) => R | undefined",
  parameters: {
    callback: {
      type: "((...args: Args) => R) | undefined",
      description:
        "What to run. It may be another function in every render. undefined, as an optional prop often is, does nothing.",
    },
  },
  returns: {
    type: "(...args: Args) => R | undefined",
    description:
      "The same function in every render. It takes what callback takes and returns what it returns; the type says undefined only if callback may be missing.",
  },
} as const satisfies Item;
