import type { Item } from "../item.ts";
import { animatedIconRows } from "../shared/animated-icon-family.ts";
import { svgNote } from "../shared/state-icon.ts";

export default {
  kind: "icon",
  id: "animated-actions",
  title: "Animated Actions",
  description: "The verbs of every toolbar: add, edit, delete, save, search and more.",
  category: "icons",
  keywords: ["plus", "pencil", "bin", "copy", "save", "magnifier", "gear", "toolbar icons"],
  imports: ["AnimatedTrashIcon", "Button"],
  usage:
    'export function DeleteButton() {\n  return (\n    <Button variant="outline">\n      <AnimatedTrashIcon />\n      Delete\n    </Button>\n  );\n}',
  examples: [
    "animated-actions-basic",
    "animated-actions-buttons",
    "animated-actions-toolbar",
    "animated-actions-menu",
  ],
  notes: [
    {
      id: "which",
      title: "The twelve icons",
      text: "`AnimatedPlusIcon`, `AnimatedCloseIcon`, `AnimatedCheckIcon`, `AnimatedEditIcon`, `AnimatedTrashIcon`, `AnimatedCopyIcon`, `AnimatedSaveIcon`, `AnimatedSearchIcon`, `AnimatedFilterIcon`, `AnimatedSettingsIcon`, `AnimatedSlidersIcon` and `AnimatedMoreIcon`. Each is an export of its own, and an app carries only those it imports.",
    },
    {
      id: "state",
      title: "For something that has changed",
      text: "These come back to the drawing they began with. For a copy symbol that stays a tick, a menu that turns into a cross or a plus that turns into a minus, take `CopyCheckIcon`, `MenuCloseIcon` and `PlusToggleIcon`.",
    },
  ],
  props: [{ component: "Every icon", rows: animatedIconRows, inherits: svgNote }],
  variants: {
    axes: {
      icon: [
        "plus",
        "close",
        "check",
        "edit",
        "trash",
        "copy",
        "save",
        "search",
        "filter",
        "settings",
        "sliders",
        "more",
      ],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      look: ["line", "duotone"],
    },
    except: [
      {
        when: { icon: ["plus", "close", "check", "filter", "more"], look: ["duotone"] },
        why: "They are made of open lines and have no closed shape to tint.",
      },
    ],
  },
  accessibility:
    "Hidden from screen readers: the word beside it says what the button does, or the button's own name. An icon button always needs one. Give the icon a label only where it stands alone. In a menu it plays when the arrow keys get to its item too.",
  motion:
    "Only what would move on the real thing moves: the bin's lid, the pencil, the knobs, and the gear by one tooth. It takes 0.4 to 0.8 seconds, by the browser's own animations, and ends at the drawing it began with. With reduced motion the icon stands still.",
  size: {
    limit: 1_800,
    why: "It is twelve drawings with their movements. An app carries only those it imports.",
  },
} as const satisfies Item;
