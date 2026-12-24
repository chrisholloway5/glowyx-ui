import type { UseEventListenerOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseEventListenerOptions> = {
  target: {
    type: '"window" | "document" | RefObject<EventTarget | null> | EventTarget | null',
    default: '"window"',
    description:
      "What to listen to. Besides elements, any object with events will do, such as a socket or a MediaQueryList. null waits.",
  },
  capture: {
    type: "boolean",
    default: "false",
    description: "Hears the event on its way down, before what lies inside the target.",
  },
  passive: {
    type: "boolean",
    description:
      "true promises not to call preventDefault, false allows it. Without it the browser decides.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false takes the listener away.",
  },
};

export default {
  kind: "hook",
  id: "use-event-listener",
  title: "useEventListener",
  description: "Adds an event listener to the window, the document or an element, and removes it.",
  category: "hooks",
  keywords: [
    "addEventListener",
    "window event",
    "keydown",
    "resize",
    "passive wheel",
    "custom event",
    "postMessage",
  ],
  imports: ["useEventListener"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage: `export function ConnectionNote() {
  const [offline, setOffline] = useState(false);
  useEventListener("offline", () => setOffline(true));
  useEventListener("online", () => setOffline(false));

  return <p role="status">{offline ? "You are offline. We keep what you write." : null}</p>;
}`,
  clientUsage: true,
  examples: ["use-event-listener-basic", "use-event-listener-element", "use-event-listener-custom"],
  exampleTitles: {
    "use-event-listener-basic": "Notice when somebody leaves the tab",
    "use-event-listener-element": "A wheel that zooms a plan and not the page",
    "use-event-listener-custom": "An event of your own",
  },
  notes: [
    {
      id: "newest-function",
      title: "The function may be new each time",
      text: "It needs no `useCallback`. The newest one runs, with the newest props and state, and the listener itself stays where it is.",
    },
    {
      id: "types",
      title: "The type of the event",
      text: "It follows from the target and the name: `keydown` gives a `KeyboardEvent`, `message` on a socket a `MessageEvent`. For an event of your own, write it.",
      code: `useEventListener<CustomEvent<Item>>("basket-add", (event) => {
  add(event.detail);
});`,
    },
    {
      id: "prevent-default",
      title: "To call preventDefault on touch and wheel",
      text: "Pass `passive: false`. React's own `onWheel` and `onTouchMove` can't call it, because React listens passively. Elsewhere, on an element that React draws, its own props such as `onClick` are simpler.",
    },
    {
      id: "late-elements",
      title: "An element that comes later",
      text: "With a ref, the element may appear, change or go away, as long as the component that calls `useEventListener` renders when it does. If only a child draws it, call the hook in that child.",
    },
    {
      id: "same-event",
      title: "The event that turned it on",
      text: "A click that sets `enabled` or mounts the component isn't heard, although it still travels up to the window. The next one is.",
    },
    {
      id: "not-heard",
      title: "What it can't hear",
      text: "What happens in a frame stays in the frame. When an event comes out of a web component, `event.target` is the component; `event.composedPath()[0]` is the element inside.",
    },
  ],
  signature:
    "useEventListener(type: string, listener: (event: Event) => void, options?: UseEventListenerOptions): void",
  parameters: {
    type: { type: "string", description: 'The event\'s name, such as "keydown".' },
    listener: {
      type: "(event: Event) => void",
      description: "What to run. The type of its event follows from the target and the name.",
    },
    "options.target": options.target,
    "options.capture": options.capture,
    "options.passive": options.passive,
    "options.enabled": options.enabled,
  },
  returns: { type: "void", description: "Nothing. The listener goes with the component." },
  accessibility:
    "A click listener doesn't make something a control: people with a keyboard or a screen reader can't reach it. Use a button. What a wheel or a gesture does needs buttons beside it, as in the second example.",
} as const satisfies Item;
