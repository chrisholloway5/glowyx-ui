import type { DockItemOwnProps, DockOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const dockProps: PropDocs<DockOwnProps> = {
  label: {
    type: "string",
    description: 'Required. Names the bar for screen readers, such as "Main" or "Tools".',
  },
  magnification: {
    type: "number",
    default: "1.4",
    description: "How big the icon under the pointer gets, from 1 to 2. 1 turns growing off.",
  },
  side: {
    type: '"top" | "bottom"',
    default: '"top"',
    description:
      'Where the labels show and which way the icons grow. Use "bottom" for a dock at the top of the page.',
  },
  color: {
    type: "string",
    default: "the theme's cobalt glow",
    description: "Colour of the lamps.",
  },
};

const dockItemProps: PropDocs<DockItemOwnProps> = {
  label: {
    type: "string",
    description: "Required. The item's name: its accessible name, and the label people see.",
  },
  href: {
    type: "string",
    description:
      "Makes the item a link. Without it, and without render, the item is a button. For a router, pass its link in render.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Turns a button off. Has no effect on a link.",
  },
};

export default {
  kind: "effect",
  id: "dock",
  title: "Dock",
  description:
    "A bar of icon links or buttons that grow under the pointer, each over a small lamp.",
  category: "interactive-effects",
  keywords: [
    "app bar",
    "icon bar",
    "toolbar",
    "tab bar",
    "bottom navigation",
    "magnify",
    "launcher",
  ],
  imports: ["Dock", "DockItem"],
  usageImports: [{ from: "lucide-react", names: ["House", "Settings"] }],
  usage:
    'export function AppDock() {\n  return (\n    <Dock label="Main">\n      <DockItem href="/" label="Home" aria-current="page">\n        <House />\n      </DockItem>\n      <DockItem href="/settings" label="Settings">\n        <Settings />\n      </DockItem>\n    </Dock>\n  );\n}',
  notes: [
    {
      id: "placing-it",
      title: "Placing it",
      text: 'To keep it at the bottom of the window, give it `fixed inset-x-0 bottom-4 mx-auto w-fit max-w-[calc(100%-1rem)]`. Without Tailwind, set it in `style`. Leave space at the end of the page, so that it covers nothing. Use `side="bottom"` for a dock at the top.',
    },
    {
      id: "room-around-it",
      title: "Room around it",
      text: "The labels need about 40 pixels above the bar, and an ancestor with `overflow: hidden` cuts them off. Full growth needs 32 pixels on each side, up to the edge of the page or of a box that scrolls. With less, the icons grow less. The bar needs a solid background.",
    },
    {
      id: "how-many-items",
      title: "How many items",
      text: "Three to ten, and five at most on a phone. More than that wrap to a second row, and don't grow. If a page has two docks, give them different names.",
    },
  ],
  examples: ["dock-app-navigation", "dock-tools"],
  props: [
    { component: "Dock", rows: dockProps, inherits: renderNote("nav") },
    {
      component: "DockItem",
      rows: dockItemProps,
      inherits: {
        ...renderNote("button"),
        text: "Also takes any attribute of its link or button. More on render in",
      },
    },
  ],
  picture: { hover: "Search" },
  variants: {
    axes: { side: ["top", "bottom"], state: ["default", "current", "disabled"] },
  },
  keyboard: [
    { keys: "Tab", action: "Moves to the next item." },
    { keys: "Enter", action: "Opens the link or presses the button." },
    { keys: "Space", action: "Presses a button." },
    { keys: "Escape", action: "Hides the label." },
  ],
  accessibility:
    "Dock is a named navigation landmark with a list of links. Each label is the item's real name: it shows on hover and on keyboard focus, and is always visible on phones, on tablets without a mouse, and in narrow windows. Every target is at least 44 pixels. Mark the page you are on with `aria-current`.",
  motion:
    "Icons grow with transforms only, so nothing around the dock moves. With reduced motion nothing grows: the label and the lamp still show.",
  size: {
    limit: 3_900,
    why: "It is two parts in one file, with the lens that moves them, the rules that place one or two labels on the page or in a box that scrolls, and the CSS for labels above, below and under the icons.",
  },
  variables: [
    {
      name: "--glowyx-dock-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner of the bar.",
      part: ">nav",
    },
    {
      name: "--glowyx-dock-pad",
      default: "0.5rem",
      description: "The space between the bar's edge and the icons.",
      part: ">nav",
    },
    {
      name: "--glowyx-dock-icon-size",
      default: "2.75rem",
      description: "How large the place of an icon is. The icon takes half of it.",
      part: ">span",
    },
    {
      name: "--glowyx-dock-label-radius",
      type: "radius",
      default: "calc(var(--radius, 1rem) * .875)",
      description: "The corner of a label that floats over an icon.",
      part: ">span",
    },
  ],
} as const satisfies Item;
