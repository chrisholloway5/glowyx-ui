import type { PlusToggleIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const plusToggleIconProps: PropDocs<PlusToggleIconOwnProps> = {
  on: onRow("Shows the minus, cross or tick instead of the plus."),
  to: {
    type: '"minus" | "cross" | "check"',
    default: '"minus"',
    description:
      "What the plus turns into: a minus for something that opens, a cross for a button that adds and then cancels, or a tick for something that was added.",
  },
  framed: {
    type: '"none" | "circle" | "square"',
    default: '"none"',
    description: "A line around it, which stays as it is while the plus turns.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "plus-toggle-icon",
  title: "Plus Toggle Icon",
  description: "A plus that turns into a minus, a cross or a tick.",
  category: "icons",
  keywords: ["plus", "minus", "add", "cross", "tick", "expand", "faq", "floating button"],
  imports: ["PlusToggleIcon", "Toggle"],
  usage:
    'export function AddToList() {\n  return (\n    <Toggle variant="outline">\n      <PlusToggleIcon to="check" /> My list\n    </Toggle>\n  );\n}',
  examples: [
    "plus-toggle-icon-basic",
    "plus-toggle-icon-add",
    "plus-toggle-icon-floating",
    "plus-toggle-icon-frames",
  ],
  notes: [
    {
      id: "which",
      title: "Which one to take",
      text: "Take the minus for questions and sections that open, the cross for a round button that opens a menu or a form, and the tick for a thing that is on a list once it was pressed. At rest all three are the same plus, so they can stand in one list.",
    },
    {
      id: "accordion",
      title: "In an Accordion",
      text: "An Accordion's trigger brings a chevron of its own. Hide that one with a class on the trigger, as the first example does. The trigger also turns the icons in it half round when it opens. A minus and a cross look the same afterwards, but a tick would stand on its head.",
      code: '<AccordionTrigger className="[&>[data-slot=accordion-icon]]:hidden">\n  Can I change my order? <PlusToggleIcon size="sm" />\n</AccordionTrigger>',
    },
  ],
  props: [{ component: "PlusToggleIcon", rows: plusToggleIconProps, inherits: svgNote }],
  variants: {
    axes: {
      to: ["minus", "cross", "check"],
      framed: ["none", "circle", "square"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      {
        when: { state: ["off"], to: ["cross", "check"] },
        why: "The plus is the same whatever it turns into.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers: the button carries the name and the state, `aria-expanded` for the minus and the cross and `aria-pressed` for the tick. Keep the button's name the same in both states and let the state say the rest.",
  motion:
    "The lines turn in 200 ms and go back from where they are when interrupted. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;
