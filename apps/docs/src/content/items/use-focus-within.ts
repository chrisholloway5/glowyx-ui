import type { UseFocusWithinOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFocusWithinOptions> = {
  onEnter: {
    type: "(event: FocusEvent) => void",
    description: "Called when the focus comes in from outside.",
  },
  onLeave: {
    type: "(event: FocusEvent | null) => void",
    description:
      "Called when the focus has gone to something outside, or nowhere. The event is null when the focused element was taken away or switched off.",
  },
  visible: {
    type: "boolean",
    default: "false",
    description: "Counts only focus that shows its ring: the keyboard's, and any in a text field.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false listens to nothing and answers false.",
  },
};

export default {
  kind: "hook",
  id: "use-focus-within",
  title: "useFocusWithin",
  description: "Tells whether focus is anywhere inside an element, and when it has truly left.",
  category: "hooks",
  keywords: [
    "focus within",
    "blur",
    "focus leave",
    "validate on blur",
    "group of fields",
    "focusout",
    "focus visible",
  ],
  imports: ["Input", "useFocusWithin"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function FullName() {
  const [left, setLeft] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  useFocusWithin(group, { onLeave: () => setLeft(true) });

  return (
    <div ref={group}>
      <Input aria-label="First name" />
      <Input aria-label="Last name" />
      {left && <p>Thank you. We check both names now.</p>}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-focus-within-basic", "use-focus-within-pause"],
  exampleTitles: {
    "use-focus-within-basic": "Check a group once it is left",
    "use-focus-within-pause": "Tips that rest while they are used",
  },
  notes: [
    {
      id: "css",
      title: "Only for the look",
      text: "To change a border or a colour, `focus-within:` in Tailwind, or `:focus-within` in CSS, does it without a script.",
    },
    {
      id: "leaving",
      title: "What counts as leaving",
      text: "The focus went to something outside, or nowhere, for instance after a press on plain text. A step to the next field isn't leaving, nor is a press on a label inside, nor another window or tab: the browser keeps the place there.",
    },
    {
      id: "removed",
      title: "When the focused element goes away",
      text: "Browsers send no event when a focused element is removed or disabled. The hook notices it a moment later and calls `onLeave` with `null`. So check the event before you read it.",
    },
    {
      id: "popups",
      title: "Popups that open from inside",
      text: "The list of a `Select` is drawn at the end of the page. It counts as inside, because its trigger names it in `aria-controls`, as all popups of this library do. One of your own needs the same.",
    },
    {
      id: "start",
      title: "At the start",
      text: "If something inside has the focus already when the component mounts, the answer is `true` and `onEnter` isn't called.",
    },
  ],
  signature:
    "useFocusWithin(ref: RefObject<Element | null>, options?: UseFocusWithinOptions): boolean",
  parameters: {
    ref: {
      type: "RefObject<Element | null>",
      description: "The element around it all.",
    },
    "options.onEnter": options.onEnter,
    "options.onLeave": options.onLeave,
    "options.visible": options.visible,
    "options.enabled": options.enabled,
  },
  returns: {
    type: "boolean",
    description: "true while the focus is inside. false on a server.",
  },
  accessibility:
    "Show errors after the group is left, not at the first step in it. What appears because of the focus must not take it. Something that moves by itself needs a pause button too, not only a rest while it has the focus.",
} as const satisfies Item;
