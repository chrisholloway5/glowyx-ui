import type { UseClickOutsideOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseClickOutsideOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description: "Pass whether the thing is open, so that nothing listens while it is closed.",
  },
  focus: {
    type: "boolean",
    default: "false",
    description: "Calls also when the keyboard focus leaves for something outside.",
  },
  ignore: {
    type: "string",
    description: 'A selector of things outside that don\'t count, such as "[data-slot=toast]".',
  },
};

export default {
  kind: "hook",
  id: "use-click-outside",
  title: "useClickOutside",
  description: "Calls you when somebody presses outside an element, but not when they scroll.",
  category: "hooks",
  keywords: [
    "click away",
    "outside click",
    "close on click outside",
    "dismiss",
    "blur",
    "focus outside",
    "on interact outside",
  ],
  imports: ["Button", "useClickOutside"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Filters() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const insideProps = useClickOutside(box, () => setOpen(false), { enabled: open });

  return (
    <div ref={box} {...insideProps}>
      <Button aria-expanded={open} onClick={() => setOpen(!open)}>
        Filters
      </Button>
      {open && <p>Only what is in stock</p>}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-click-outside-basic", "use-click-outside-popup", "use-click-outside-focus"],
  exampleTitles: {
    "use-click-outside-basic": "A panel that folds away",
    "use-click-outside-popup": "With a Select inside",
    "use-click-outside-focus": "Closes when Tab leaves, and on Escape",
  },
  notes: [
    {
      id: "ready-made",
      title: "Popups have it already",
      text: "`Popover`, `Menu`, `Dialog` and `Select` close on a press outside by themselves, and take care of Escape, the focus and names as well. This hook is for panels that stand in the page.",
    },
    {
      id: "trigger",
      title: "The button counts as inside",
      text: "Put the button that opens the panel inside too, or give both refs. Otherwise a press on it closes the panel, and its own `onClick` opens it again.",
      code: "useClickOutside([button, panel], () => setOpen(false), { enabled: open });",
    },
    {
      id: "inside-props",
      title: "Popups that open from inside",
      text: "The list of a `Select` or a `Menu` is drawn at the end of the page, outside your element. Spread what the hook returns on that element: then all that React draws from inside counts as inside. If you have an `onPointerDownCapture` or `onFocusCapture` of your own there, call both.",
    },
    {
      id: "what-counts",
      title: "What counts as a press",
      text: "It begins and ends outside, with less than 10 px between, with any button. Scrolling with a finger, a drag of a scrollbar, and selecting text from inside to outside don't count. A press into a frame counts once, when the frame takes the focus.",
    },
    {
      id: "what-was-pressed",
      title: "What was pressed still works",
      text: "The hook calls you with the click, so a panel that closes and moves the page doesn't pull the button away from under the finger.",
    },
    {
      id: "tests",
      title: "In your tests",
      text: "Press as people do, with `userEvent.click` from Testing Library. `fireEvent.click` sends a click without the press before it, which is none.",
    },
  ],
  signature:
    "useClickOutside(ref: RefObject<Element | null> | readonly RefObject<Element | null>[], onOutside: (event: PointerEvent | FocusEvent) => void, options?: UseClickOutsideOptions): InsideProps",
  parameters: {
    ref: {
      type: "RefObject<Element | null> | readonly RefObject<Element | null>[]",
      description:
        "What counts as inside. A list may be written in the render. While none of them is in the page, nothing is outside.",
    },
    onOutside: {
      type: "(event: PointerEvent | FocusEvent) => void",
      description:
        "Called once for each press outside, and with focus when the focus leaves. It may be a new function in every render.",
    },
    "options.enabled": options.enabled,
    "options.focus": options.focus,
    "options.ignore": options.ignore,
  },
  returns: {
    type: "{ onPointerDownCapture, onFocusCapture }",
    description:
      "Two handlers for the outermost element. Only needed when popups open from inside. They are the same in every render.",
  },
  accessibility:
    "A press outside may never be the only way to close something: keep a button, and close on Escape. Something that lies over the page should also close when Tab leaves it, with `focus`, or it hides what has the focus.",
} as const satisfies Item;
