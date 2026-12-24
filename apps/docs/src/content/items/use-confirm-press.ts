import type { UseConfirmPressOptions, UseConfirmPressReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseConfirmPressOptions> = {
  onConfirm: {
    type: "() => void",
    description: "Called when a second press confirms: once for each time it was armed.",
  },
  wait: {
    type: "number",
    default: "500",
    description:
      "How long after a press the next one counts, in milliseconds. It keeps a double click, or a hand that taps twice, from confirming what the first tap only asked about.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing arms or confirms, and what is armed is not any more.",
  },
};

const returned: PropDocs<UseConfirmPressReturn> = {
  armed: {
    type: "boolean",
    description: "Whether the next press confirms. Change the button's words by it.",
  },
  press: {
    type: "() => void",
    description:
      "For each completed press, such as onClick: the first one arms, the next one confirms.",
  },
  arm: {
    type: "() => void",
    description: "Arms it without a press, for a gesture of your own.",
  },
  reset: { type: "() => void", description: "Goes back to the start." },
};

export default {
  kind: "hook",
  id: "use-confirm-press",
  title: "useConfirmPress",
  description: "One press arms, a second confirms: for buttons that must not act by accident.",
  category: "hooks",
  keywords: [
    "confirm button",
    "press again to delete",
    "double confirm",
    "two step button",
    "accidental click",
    "are you sure",
  ],
  imports: ["Button", "useConfirmPress"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function DeleteDraft({ onDelete }: { onDelete: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { armed, press } = useConfirmPress(ref, { onConfirm: onDelete });

  return (
    <Button ref={ref} variant="destructive" onClick={press}>
      {armed ? "Press again to delete" : "Delete draft"}
    </Button>
  );
}`,
  clientUsage: true,
  examples: ["use-confirm-press-delete", "use-confirm-press-list"],
  exampleTitles: {
    "use-confirm-press-delete": "Delete a draft",
    "use-confirm-press-list": "One in each row",
  },
  notes: [
    {
      id: "back",
      title: "What takes it back",
      text: "Escape, a press anywhere else, and the focus going elsewhere. Escape takes back only the question, so a dialog around the button stays open. There is no timer: a button that forgets the first press after a few seconds is out of reach for people who read slowly or press with a switch.",
    },
    {
      id: "when",
      title: "When to use something else",
      text: "Two presses suit small things people do often, such as removing a row. If there is something to explain, or a lot is lost, ask in an Alert Dialog. If it can be undone, do it at once and offer that.",
    },
  ],
  signature:
    "useConfirmPress(ref: RefObject<Element | null>, options: UseConfirmPressOptions): UseConfirmPressReturn",
  parameters: {
    ref: {
      type: "RefObject<Element | null>",
      description: "The button, or the element around a control of your own.",
    },
    "options.onConfirm": options.onConfirm,
    "options.wait": options.wait,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UseConfirmPressReturn",
    description: "The functions stay the same at every render.",
    rows: returned,
  },
  accessibility:
    "Say in the button's own words what the next press does, such as “Press again to delete”: a colour alone tells nobody. Most screen readers don't read a button again when its words change, so say it with `useAnnounce` too, whose region is in the page from the start. It works the same with a mouse, by touch and with Enter or Space.",
} as const satisfies Item;
