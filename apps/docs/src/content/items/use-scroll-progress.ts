import type { ScrollProgressOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<ScrollProgressOptions> = {
  from: {
    type: '"enter" | "center" | "leave" | number',
    default: '"enter"',
    description:
      "Where the number is 0. `enter`: the element's first edge comes into the view. `center`: its middle meets the middle of the view. `leave`: its last edge goes out. A number is a share of the way from enter to leave.",
  },
  to: {
    type: '"enter" | "center" | "leave" | number',
    default: '"leave"',
    description: "Where the number is 1, in the same words. It has to come after `from`.",
  },
  axis: { type: '"x" | "y"', default: '"y"', description: "Which way the page or box scrolls." },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the calls. Pass `useReducedMotion()` when the number moves something. What was written last stays.",
  },
};

export default {
  kind: "hook",
  id: "use-scroll-progress",
  title: "useScrollProgress",
  description: "Calls you with a number from 0 to 1 as an element travels through the view.",
  category: "hooks",
  keywords: [
    "scroll animation",
    "scroll-linked",
    "parallax",
    "scroll position",
    "scrollytelling",
    "scroll timeline",
  ],
  imports: ["useScrollProgress"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Photo() {
  const frame = useRef<HTMLDivElement>(null);
  const photo = useRef<HTMLImageElement>(null);

  useScrollProgress(frame, (progress) => {
    photo.current?.style.setProperty("opacity", String(progress));
  }, { to: "center" });

  return (
    <div ref={frame}>
      <img ref={photo} src="/harbour.jpg" alt="Boats in the harbour at dawn" />
    </div>
  );
}`,
  clientUsage: true,
  examples: [
    "use-scroll-progress-basic",
    "use-scroll-progress-step",
    "use-scroll-progress-sideways",
  ],
  exampleTitles: {
    "use-scroll-progress-basic": "A line that is drawn on the way",
    "use-scroll-progress-step": "Which part is being read",
    "use-scroll-progress-sideways": "A row that scrolls sideways",
  },
  notes: [
    {
      id: "scroller",
      title: "The page, or a box",
      text: "The hook finds the box around the element that people can scroll, and takes the page when there is none. A box with `overflow: hidden` isn't one, so a card with round corners doesn't stop it.",
    },
    {
      id: "sticky",
      title: "Sticky elements",
      text: "An element that sticks stands still, and so does its number. Give the ref to the tall element around it instead.",
    },
    {
      id: "page-end",
      title: "At the end of the page",
      text: "The last element of a page never leaves the view, so its number doesn't reach 1. Choose a `to` that it can reach, such as `center`. In the same way the first element of a page doesn't begin at 0.",
    },
    {
      id: "state",
      title: "Keep it out of the state",
      text: "The function is called for every frame of a scroll. Write the number to an element, as the first example does. A state that changes rarely, such as the number of a step, is fine.",
    },
  ],
  signature:
    "useScrollProgress(ref: RefObject<Element | null>, onProgress: (progress: number, offset: number) => void, options?: ScrollProgressOptions): void",
  parameters: {
    ref: {
      type: "RefObject<Element | null>",
      description:
        "The element whose place counts. Its own `transform` doesn't, so it may move itself.",
    },
    onProgress: {
      type: "(progress: number, offset: number) => void",
      description:
        "Called once when the element is there, and then when something has changed, once a frame at most. `offset` is how far the page or box is from its start, in px. It may be a new function on every render.",
    },
    "options.from": options.from,
    "options.to": options.to,
    "options.axis": options.axis,
    "options.disabled": options.disabled,
  },
  returns: { type: "void", description: "Nothing: it never renders the component." },
  accessibility:
    "What people should know has to be in the page without scrolling effects too. A box that scrolls and holds nothing focusable needs `tabIndex={0}`, a role and a name, so that people can scroll it with the keys.",
  motion:
    "It doesn't ask for reduced motion itself, because the number may drive something that doesn't move. When it does move something, pass `useReducedMotion()` as `disabled`. All who follow the same page or box share one listener, and everything is measured before anything is written.",
} as const satisfies Item;
