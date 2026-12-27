import type { UseViewTimeOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseViewTimeOptions> = {
  atLeast: {
    type: "number",
    default: "0.5",
    description:
      "How much of the element has to show, from 0 to 1. Of one that is taller than the window, that share of the window.",
    range: [0, 1, 0.1],
  },
  idleAfter: {
    type: "number",
    default: "30000",
    description:
      "How long without a move, a scroll, a press or a key until nobody is there, in milliseconds. This time still counts, and the next move goes on from there.",
    range: [1000, 600000, 1000],
  },
  onTime: {
    type: "(ms: number) => void",
    description:
      "Called with all the time so far, in milliseconds, each time the looking ends: scrolled away, the tab hidden, nobody there, or the component gone. The last call counts.",
  },
};

export default {
  kind: "hook",
  id: "use-view-time",
  title: "useViewTime",
  description: "How long somebody has really looked at an element, in seconds.",
  category: "hooks",
  keywords: [
    "view time",
    "time on page",
    "dwell time",
    "read time",
    "engagement",
    "idle",
    "intersection observer",
  ],
  imports: ["useViewTime"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Article({ save }: { save: (ms: number) => void }) {
  const article = useRef<HTMLElement>(null);
  useViewTime(article, { onTime: save });

  return <article ref={article}>The words that somebody may read.</article>;
}`,
  clientUsage: true,
  examples: ["use-view-time-basic", "use-view-time-article"],
  exampleTitles: {
    "use-view-time-basic": "The seconds of a card",
    "use-view-time-article": "Tell the time when the reader leaves",
  },
  notes: [
    {
      id: "looking",
      title: "What counts as looking",
      text: "Three things at once: `atLeast` of the element is on screen, the tab is in front, and there was a move, a scroll, a press or a key within `idleAfter`. A long text needs a longer `idleAfter`, for people read without a move, and for a video `Infinity` is right. A dialog that lies over the element isn't noticed, and nobody can tell from a page whether people truly read it.",
    },
    {
      id: "send",
      title: "Send it with `onTime`",
      text: "It has the time of this visit so far, and comes again when somebody looks longer. So send it with an id of the visit and let your server keep the newest, and use `navigator.sendBeacon`, or `fetch` with `keepalive`: the page may be gone a moment later.",
    },
    {
      id: "consent",
      title: "Ask before you count people",
      text: "In many countries you need consent before you keep how long a person looked at something. A hook can't be left out on its own, so call it in a small component that draws nothing, and put that on the page once there is one.",
    },
  ],
  signature: "useViewTime(ref: RefObject<Element | null>, options?: UseViewTimeOptions): number",
  parameters: {
    ref: {
      type: "RefObject<Element | null>",
      description: "The element to look at.",
    },
    "options.atLeast": options.atLeast,
    "options.idleAfter": options.idleAfter,
    "options.onTime": options.onTime,
  },
  returns: {
    type: "number",
    description:
      "The whole seconds so far, looked at once a second. `0` on a server. A component with another `key` begins at 0 again.",
  },
  accessibility:
    "Nothing to see and nothing to say. Don't put the seconds in a status region: it would speak every second.",
} as const satisfies Item;
