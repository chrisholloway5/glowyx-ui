import type { MenuCloseIconOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { onRow, stateIconRows, svgNote } from "../shared/state-icon.ts";
import type { PropDocs } from "../types.ts";

const menuCloseIconProps: PropDocs<MenuCloseIconOwnProps> = {
  on: onRow("Shows the cross, arrow or chevron instead of the menu lines."),
  to: {
    type: '"cross" | "arrow" | "chevron"',
    default: '"cross"',
    description:
      "What the lines turn into: a cross to close, an arrow to go back, or a chevron that points down.",
  },
  lines: { type: "2 | 3", default: "3", description: "How many lines the menu has." },
  align: {
    type: '"full" | "start"',
    default: '"full"',
    description: "With start, the last line is shorter and stands at the start of the text.",
  },
  ...stateIconRows,
};

export default {
  kind: "icon",
  id: "menu-close-icon",
  title: "Menu Close Icon",
  description: "Menu lines that turn into a cross when the menu opens.",
  category: "icons",
  keywords: ["hamburger", "burger menu", "close", "cross", "back arrow", "animated icon"],
  imports: ["Button", "Menu", "MenuCloseIcon", "MenuContent", "MenuItem", "MenuTrigger"],
  usage:
    'export function PagesMenu() {\n  return (\n    <Menu>\n      <MenuTrigger render={<Button variant="ghost" size="icon" aria-label="Menu" />}>\n        <MenuCloseIcon />\n      </MenuTrigger>\n      <MenuContent>\n        <MenuItem>Orders</MenuItem>\n        <MenuItem>Customers</MenuItem>\n      </MenuContent>\n    </Menu>\n  );\n}',
  examples: [
    "menu-close-icon-basic",
    "menu-close-icon-in-a-navbar",
    "menu-close-icon-shapes",
    "menu-close-icon-lines",
  ],
  notes: [
    {
      id: "follows",
      title: "It follows its button",
      text: "Inside the trigger of a Menu, a Drawer, a Popover or a Collapsible the icon needs no state: it reads the trigger's `aria-expanded`, so it can't say anything else than what a screen reader hears. In a button of your own, set `aria-expanded` on the button or pass `on`.",
      code: '<button type="button" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>\n  <MenuCloseIcon />\n</button>',
    },
    {
      id: "covered",
      title: "When the drawer covers the button",
      text: "A cross that lies under a drawer or its backdrop looks as if it could be pressed. Let the drawer come from a side that leaves the button in sight, where a press on it closes the drawer too. If the drawer covers it, pass `on={false}`: the lines then stay as they are, and the drawer's own close button does the work.",
    },
  ],
  props: [{ component: "MenuCloseIcon", rows: menuCloseIconProps, inherits: svgNote }],
  variants: {
    axes: {
      to: ["cross", "arrow", "chevron"],
      lines: [2, 3],
      align: ["full", "start"],
      size: ["sm", "md", "lg"],
      weight: ["light", "regular", "bold"],
      state: ["off", "on"],
    },
    except: [
      {
        when: { state: ["off"], to: ["arrow", "chevron"] },
        why: "The menu lines are the same whatever they turn into.",
      },
      {
        when: { state: ["on"], lines: [2] },
        why: "Two lines and three turn into the same drawing.",
      },
      {
        when: { state: ["on"], align: ["start"] },
        why: "The short line turns into the same drawing as a whole one.",
      },
    ],
  },
  accessibility:
    'Hidden from screen readers: the button carries the name and the state. Call the button "Menu" in both states and leave the rest to aria-expanded. A name that changes to "Close" as well says it twice. The arrow and the short last line turn round in right-to-left text.',
  motion:
    "The lines meet and then turn, in 200 ms, and go back from where they are when interrupted. It is CSS alone, so nothing plays when the page opens. With reduced motion the change is instant.",
} as const satisfies Item;
