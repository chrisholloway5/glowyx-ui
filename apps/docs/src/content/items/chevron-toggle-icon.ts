import type { ChevronToggleIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const chevronToggleIconProps: PropDocs<ChevronToggleIconOwnProps> = {
  on: onRow("Shows that something is open."),
  motion: {
    type: '"flip" | "turn" | "quarter"',
    default: '"flip"',
    description:
      "Flip bends the chevron through a flat line from down to up. Turn turns it half round to the same place. Quarter turns it from the end of the text to down, for trees and side lists.",
  },
  pair: {
    type: "boolean",
    default: "false",
    description:
      "Two chevrons that point apart while closed and at each other while open, for a list that grows both ways. With quarter they point to the sides first, then up and down.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "chevron-toggle-icon",
  title: "Chevron Toggle Icon",
  description: "A chevron that shows whether something is open or closed.",
  category: "icons",
  keywords: ["chevron", "arrow", "expand", "collapse", "disclosure", "caret", "tree"],
  imports: ["ChevronToggleIcon", "Collapsible", "CollapsibleContent", "CollapsibleTrigger"],
  usage:
    'export function Delivery() {\n  return (\n    <Collapsible>\n      <CollapsibleTrigger className="flex items-center gap-2">\n        Delivery <ChevronToggleIcon size="sm" />\n      </CollapsibleTrigger>\n      <CollapsibleContent>Two to four working days.</CollapsibleContent>\n    </Collapsible>\n  );\n}',
  examples: [
    "chevron-toggle-icon-basic",
    "chevron-toggle-icon-tree",
    "chevron-toggle-icon-pair",
    "chevron-toggle-icon-motions",
  ],
  notes: [
    {
      id: "follows",
      title: "It follows its button",
      text: "Inside the trigger of a Collapsible, a Menu or a Popover the icon needs no state: it reads the trigger's `aria-expanded`. Each icon looks at its own button only, so opening one level of a nested list leaves the chevrons inside it as they are.",
      code: '<button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>\n  Details <ChevronToggleIcon />\n</button>',
    },
    {
      id: "accordion",
      title: "In an Accordion",
      text: "An Accordion's trigger has a chevron already, and turns every icon that is a direct child of it. You don't need this one there.",
    },
  ],
  props: [{ component: "ChevronToggleIcon", rows: chevronToggleIconProps, inherits: svgNote }],
  variants: {
    axes: {
      motion: ["flip", "turn", "quarter"],
      pair: [false, true],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      {
        when: { motion: ["turn"] },
        why: "It looks as flip does, open and closed. Only the way there differs.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers: `aria-expanded` on the button says whether it is open. Give the icon no `label` there, or it is said twice. In right-to-left text, quarter points to the left while closed and turns down the other way round.",
  motion:
    "The change takes 200 ms and turns back from where it is when interrupted. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;
