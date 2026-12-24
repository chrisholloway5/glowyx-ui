import type { UseThrottledCallbackOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseThrottledCallbackOptions> = {
  leading: { type: "boolean", default: "true", description: "Run on the first call." },
  trailing: {
    type: "boolean",
    default: "true",
    description: "Run after the last call too, with its arguments.",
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
  id: "use-throttled-callback",
  title: "useThrottledCallback",
  description:
    "Calls your function at most once in a while, or once a frame, however often it fires.",
  category: "hooks",
  keywords: ["throttle", "useThrottleFn", "requestAnimationFrame", "pointer move", "limit calls"],
  imports: ["Slider", "useThrottledCallback"],
  usage: `export function Zoom({ onPreview }: { onPreview: (zoom: number) => void }) {
  const preview = useThrottledCallback(onPreview, 100);

  return <Slider aria-label="Zoom" defaultValue={50} onValueChange={(zoom) => preview(zoom)} />;
}`,
  clientUsage: true,
  examples: [
    "use-throttled-callback-basic",
    "use-throttled-callback-frame",
    "use-throttled-callback-value",
  ],
  exampleTitles: {
    "use-throttled-callback-basic": "A live price while a slider moves",
    "use-throttled-callback-frame": "Follow the pointer once a frame",
    "use-throttled-callback-value": "A throttled value in three lines",
  },
  notes: [
    {
      id: "last-call",
      title: "The last call arrives",
      text: "With `trailing` on, the last call of a burst always runs, so a thing that is dragged ends where it was let go. A single call runs once, never twice.",
    },
    {
      id: "frame",
      title: "Once a frame",
      text: 'Give `"frame"` for what follows a pointer or measures the page. A hidden tab draws no frames, so there nothing is held back: a waiting call is made when the page is hidden, and later ones run at once. Scroll events come once a frame by themselves in today\'s browsers; `"frame"` gains nothing there.',
    },
    {
      id: "value",
      title: "A throttled value",
      text: "There is no hook of its own for it. Keep the value in state and set it through the function:",
      code: "const [preview, setPreview] = useState(title);\nconst showPreview = useThrottledCallback(setPreview, 500);\n// in the event: showPreview(event.target.value)",
    },
    {
      id: "which-one",
      title: "Which one?",
      text: "Throttle keeps up on the way, as a preview does. `useDebouncedCallback` waits for the end, as a search does.",
    },
  ],
  signature:
    'useThrottledCallback<Args extends unknown[]>(callback: (...args: Args) => unknown, interval: number | "frame", options?: UseThrottledCallbackOptions): RateLimited<Args>',
  parameters: {
    callback: {
      type: "(...args: Args) => unknown",
      description: "What to run. It may be another function in every render: the newest one runs.",
    },
    interval: {
      type: 'number | "frame"',
      description:
        "The least time between two runs, in milliseconds, or once for each frame the browser draws. It may change at any time.",
    },
    "options.leading": options.leading,
    "options.trailing": options.trailing,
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
    "The hook limits calls, not movement: what glides after the pointer still has to ask `useReducedMotion`.",
} as const satisfies Item;
