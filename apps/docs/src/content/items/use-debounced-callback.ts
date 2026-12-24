import type { UseDebouncedCallbackOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDebouncedCallbackOptions> = {
  leading: {
    type: "boolean",
    default: "false",
    description: "Run on the first call, and hold back those that follow.",
  },
  trailing: {
    type: "boolean",
    default: "true",
    description: "Run after the pause, with the arguments of the last call.",
  },
  maxWait: {
    type: "number",
    description: "Run at least this often while calls keep coming, in milliseconds.",
  },
  onUnmount: {
    type: '"cancel" | "flush"',
    default: '"cancel"',
    description:
      "What becomes of a waiting call when the component goes: forget it, or make it. With flush it is also made when the page is hidden or closed.",
  },
};

export default {
  kind: "hook",
  id: "use-debounced-callback",
  title: "useDebouncedCallback",
  description: "Waits for a pause before it calls your function, and cleans up after itself.",
  category: "hooks",
  keywords: ["debounce", "useDebounceFn", "auto save", "delay a call", "flush", "maxWait"],
  imports: ["Textarea", "useDebouncedCallback"],
  usage: `export function Notes({ onSave }: { onSave: (text: string) => void }) {
  const save = useDebouncedCallback(onSave, 1000, { onUnmount: "flush" });

  return <Textarea aria-label="Notes" onChange={(event) => save(event.target.value)} />;
}`,
  clientUsage: true,
  examples: [
    "use-debounced-callback-basic",
    "use-debounced-callback-flush",
    "use-debounced-callback-leading",
  ],
  exampleTitles: {
    "use-debounced-callback-basic": "One message once the slider rests",
    "use-debounced-callback-flush": "Nothing is lost when a panel closes",
    "use-debounced-callback-leading": "Act at once, then wait",
  },
  notes: [
    {
      id: "stable",
      title: "Write it as it comes",
      text: "The callback and the options may be new in every render: no `useCallback` and no `useMemo` is needed. The function you get back is always the same one, so it can go into a dependency list, and it runs the callback of the newest render.",
    },
    {
      id: "change",
      title: "A new delay",
      text: "A waiting call stays when `delay` or `maxWait` changes, and waits the new time from then on, but no longer than `maxWait` if the delay keeps changing. It isn't lost either when you turn `trailing` off: it is made at once.",
    },
    {
      id: "is-pending",
      title: "isPending is a question, not a state",
      text: "Ask `isPending()` in an event handler. Nothing renders when the answer changes; for a sign that something is still to be saved, compare two values in state.",
    },
    {
      id: "events",
      title: "React's events",
      text: "`event.currentTarget` is empty by the time the callback runs. Read what you need first, and pass that.",
      code: "// Wrong: currentTarget is null after the pause\n<input onChange={useDebouncedCallback((e) => save(e.currentTarget.value), 300)} />\n\n// Right\n<input onChange={(e) => save(e.currentTarget.value)} />",
    },
    {
      id: "which-one",
      title: "Which one?",
      text: "Debounce waits for the end, as a search does. `useThrottledCallback` keeps up on the way, as a preview does. To delay a value and not a call, take `useDebouncedValue`.",
    },
  ],
  signature:
    "useDebouncedCallback<Args extends unknown[]>(callback: (...args: Args) => unknown, delay: number, options?: UseDebouncedCallbackOptions): RateLimited<Args>",
  parameters: {
    callback: {
      type: "(...args: Args) => unknown",
      description: "What to run. It gets the arguments of the last call.",
    },
    delay: { type: "number", description: "How long the calls have to pause, in milliseconds." },
    "options.leading": options.leading,
    "options.trailing": options.trailing,
    "options.maxWait": options.maxWait,
    "options.onUnmount": options.onUnmount,
  },
  returns: {
    type: "RateLimited<Args>",
    description:
      "A function with the parameters of callback, the same in every render. After the component is gone it does nothing.",
    rows: {
      cancel: { type: "() => void", description: "Forgets the waiting call." },
      flush: { type: "() => void", description: "Makes the waiting call now, if there is one." },
      isPending: { type: "() => boolean", description: "Whether a call waits." },
    },
  },
  accessibility:
    "Don't delay what a person must see at once: the field's own text, or the message under a field they are mending.",
} as const satisfies Item;
