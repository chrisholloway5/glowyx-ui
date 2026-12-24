import type { UseFocusTrapOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFocusTrapOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description:
      "Whether it holds the focus now. Leave it out when the element is only there while it is open.",
  },
  initialFocus: {
    type: "RefObject<HTMLElement | null> | false",
    default: "the first control",
    description:
      "What takes the focus at the start. By default what has autoFocus, else the first thing that Tab reaches, else the element itself. false leaves it to you.",
  },
  returnFocus: {
    type: "RefObject<HTMLElement | null> | boolean",
    default: "true",
    description:
      "What gets the focus at the end. true gives it back to what had it before, or to the nearest part around it if that is gone. false leaves it to you.",
  },
  keep: {
    type: "string",
    description: 'A selector for parts of the page that stay usable, such as "[data-help]".',
  },
};

export default {
  kind: "hook",
  id: "use-focus-trap",
  title: "useFocusTrap",
  description: "Keeps focus in a part of the page and gives it back afterwards.",
  category: "hooks",
  keywords: ["focus lock", "modal", "inert", "restore focus", "return focus", "tab loop", "dialog"],
  imports: ["Button", "useFocusTrap"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Panel({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel);

  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Filter"
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      <Button onClick={onClose}>Done</Button>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-focus-trap-basic", "use-focus-trap-nested"],
  exampleTitles: {
    "use-focus-trap-basic": "A panel over a map",
    "use-focus-trap-nested": "A question inside the panel",
  },
  notes: [
    {
      id: "dialog-first",
      title: "Take a Dialog if you can",
      text: "Dialog, Drawer and Alert Dialog do all this, and close, scroll and animate as well. The hook is for something modal that they can't be, such as a panel inside a map.",
    },
    {
      id: "inert",
      title: "The rest of the page is inert",
      text: "It can't be focused, pressed or read, as beside a modal `<dialog>`. Tab goes from the last control to the browser's own bar and back, which is right. Tailwind's `inert:` shows people what is out of use.",
      code: `<main className="inert:opacity-50">…</main>`,
    },
    {
      id: "popups",
      title: "Popups, toasts and live regions",
      text: "What opens afterwards at the end of the page, such as the list of a `Select`, stays usable. So does what is read out by itself: an element with `aria-live`, or with the role `status` or `alert`, and everything in it. Name other parts with `keep`.",
    },
    {
      id: "escape",
      title: "Closing is yours",
      text: "The hook closes nothing. Listen for Escape on the element, and have a button that closes it. The element gets a `tabindex` of -1 if it has none, so that the focus stays inside, and Escape is heard, after a press on plain text.",
    },
    {
      id: "nested",
      title: "One inside another",
      text: "The newest counts. They may end in any order, and what was inert before stays inert.",
    },
    {
      id: "gone",
      title: "When the opener is gone",
      text: "After the row with the button was deleted, the focus goes to the first control in what is left around it, and not to the top of the page. If you know a better place, name it in `returnFocus`. A focus that you set yourself while closing is left alone.",
    },
  ],
  signature:
    "useFocusTrap(ref: RefObject<HTMLElement | null>, options?: UseFocusTrapOptions): void",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      description: "The element that holds the focus. It may come and go.",
    },
    "options.enabled": options.enabled,
    "options.initialFocus": options.initialFocus,
    "options.returnFocus": options.returnFocus,
    "options.keep": options.keep,
  },
  returns: { type: "void", description: "Nothing. It ends with the element or the component." },
  accessibility:
    'Give the element `role="dialog"`, `aria-modal="true"` and a name, and a way out by Escape and by a button. For a warning that must be answered take Alert Dialog. What isn\'t modal must not hold the focus.',
} as const satisfies Item;
