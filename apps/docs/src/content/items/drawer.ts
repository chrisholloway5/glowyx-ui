import type { DrawerContentProps, DrawerProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { descriptionNote } from "../shared/dialogs.ts";
import { baseUi } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const drawerProps: PropDocs<Pick<DrawerProps, "side" | "open" | "defaultOpen" | "onOpenChange">> = {
  side: {
    type: '"top" | "right" | "bottom" | "left"',
    default: '"right"',
    description: "The edge it slides in from, and the way it is swiped away.",
  },
  open: {
    type: "boolean",
    description: "Whether it is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called when it opens or closes.",
  },
};

const drawerContentProps: PropDocs<
  Pick<DrawerContentProps, "showCloseButton" | "closeLabel" | "container">
> = {
  showCloseButton: {
    type: "boolean",
    default: "true",
    description:
      "Shows an icon button that closes the drawer, in the top-right corner (top-left in right-to-left text).",
  },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The close button's accessible name. Translate it for your language.",
  },
  container: containerRow("the drawer"),
};

export default {
  kind: "component",
  id: "drawer",
  title: "Drawer",
  description: "A panel that slides in from an edge of the screen and can be swiped away.",
  category: "overlays",
  keywords: ["sheet", "side panel", "bottom sheet", "off canvas", "slide over", "mobile menu"],
  imports: [
    "Button",
    "Drawer",
    "DrawerClose",
    "DrawerContent",
    "DrawerDescription",
    "DrawerFooter",
    "DrawerHeader",
    "DrawerTitle",
    "DrawerTrigger",
  ],
  usage:
    'export function FilterDrawer() {\n  return (\n    <Drawer>\n      <DrawerTrigger render={<Button variant="outline" />}>Filters</DrawerTrigger>\n      <DrawerContent>\n        <DrawerHeader>\n          <DrawerTitle>Filters</DrawerTitle>\n          <DrawerDescription>Narrow the list of results.</DrawerDescription>\n        </DrawerHeader>\n        <DrawerFooter>\n          <DrawerClose render={<Button />}>Apply filters</DrawerClose>\n        </DrawerFooter>\n      </DrawerContent>\n    </Drawer>\n  );\n}',
  examples: ["drawer-basic", "drawer-sides"],
  notes: [descriptionNote("DrawerDescription")],
  props: [
    {
      component: "Drawer",
      rows: drawerProps,
      inherits: {
        text: "side takes the place of Base UI's swipeDirection, and Bottom Sheet has the snap points. For the other props of Drawer and its parts, see",
        label: "Base UI Drawer",
        href: baseUi("drawer"),
      },
    },
    {
      component: "DrawerContent",
      rows: drawerContentProps,
      inherits: {
        text: "Its sizes, a body that scrolls between a head and a foot, and drawers that leave the page in use are on the page of",
        label: "Drawer Layout",
        href: "/docs/components/drawer-layout/",
      },
    },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Enter or Space", action: "On the trigger, opens the drawer." },
    { keys: "Tab", action: "Moves between controls. Focus stays inside." },
    { keys: "Escape", action: "Closes the drawer." },
  ],
  accessibility:
    "Read as a dialog named by DrawerTitle. Focus moves in when it opens and back to the trigger when it closes. Swiping is extra: the close button and Escape always work.",
  motion:
    "Slides in from its edge over 150 ms. With reduced motion it appears at once. A swipe moves it with the finger, and the backdrop fades as it goes.",
  size: {
    limit: 3800,
    why: "Four sides, each with its swipe and its sizes, and an edge that resizes it.",
  },
  variables: [
    {
      name: "--glowyx-drawer-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corners on the side of the page.",
      part: "drawer-content",
    },
    {
      name: "--glowyx-drawer-size",
      default: "var(--glowyx-width-sheet, 24rem)",
      description: "The width of one at a side, which leaves 3rem of a narrow screen.",
      part: "drawer-content",
    },
    {
      name: "--glowyx-drawer-pad",
      default: "var(--glowyx-pad-dialog, 1.5rem)",
      description: "The space inside.",
      part: "drawer-inner",
    },
    {
      name: "--glowyx-drawer-handle",
      default: "0.25rem",
      description: "How thick the edge is by which it is made wider.",
      part: "drawer-content",
    },
  ],
} as const satisfies Item;
