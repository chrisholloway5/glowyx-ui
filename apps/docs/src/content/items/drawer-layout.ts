import type { DrawerBarProps, DrawerContentProps, DrawerFooterProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const contentProps: PropDocs<
  Pick<
    DrawerContentProps,
    | "size"
    | "variant"
    | "backdrop"
    | "scroll"
    | "resizable"
    | "width"
    | "defaultWidth"
    | "minWidth"
    | "maxWidth"
    | "onWidthChange"
    | "resizeLabel"
  >
> = {
  size: {
    type: '"sm" | "md" | "lg" | "xl" | "full"',
    default: '"md"',
    description:
      "How wide a drawer from the left or right is: 20, 24, 32 or 48rem, or the whole screen. xl takes all of a phone. One from above or below is as high as its content, or with full as high as the screen.",
  },
  variant: {
    type: '"edge" | "floating"',
    default: '"edge"',
    description: "floating keeps it 8px away from the edges of the screen.",
  },
  backdrop: {
    type: '"dim" | "none"',
    default: '"dim"',
    description:
      "none leaves the page as bright as it is. With modal={false} on Drawer the page can be used too.",
  },
  scroll: {
    type: '"all" | "body"',
    default: '"all"',
    description:
      "What scrolls when it is higher than the screen: all of the content, or only DrawerBody.",
  },
  resizable: {
    type: "boolean",
    default: "false",
    description:
      "Lets people move the inner edge of a drawer from the left or right. Not on a phone.",
  },
  width: {
    type: "number",
    description: "The width of a resizable drawer, in pixels. Use with onWidthChange.",
  },
  defaultWidth: {
    type: "number",
    description: "The width it begins with when you do not control it. Without it, that of size.",
  },
  minWidth: { type: "number", default: "280", description: "How narrow it gets, in pixels." },
  maxWidth: {
    type: "number",
    default: "960",
    description: "How wide it gets, in pixels. A strip of the page is always left.",
  },
  onWidthChange: {
    type: "(width: number) => void",
    description: "Called with the width that a drag ends with, and with that of every key.",
  },
  resizeLabel: {
    type: "string",
    default: '"Change width"',
    description: "The accessible name of the edge that changes the width.",
  },
};

const barProps: PropDocs<Pick<DrawerBarProps, "start" | "end" | "divided" | "children">> = {
  start: { type: "ReactNode", description: "Before the title: Back, or Previous and Next." },
  end: {
    type: "ReactNode",
    description:
      "After the title: the actions. An OverflowList puts those without room into its menu before the title is cut.",
  },
  divided: {
    type: "boolean",
    default: "false",
    description: "Keeps the line towards the body there always.",
  },
  children: { type: "ReactNode", description: "The title, which names the drawer." },
};

const dividedProps: PropDocs<Pick<DrawerFooterProps, "divided">> = {
  divided: {
    type: "boolean",
    default: "false",
    description:
      "With scroll body, keeps the line towards the body there always. Without it the line shows only while there is more that way.",
  },
};

export default {
  kind: "component",
  id: "drawer-layout",
  title: "Drawer Layout",
  description: "Fixed heads and feet, sizes, and drawers that leave the page in use.",
  category: "overlays",
  keywords: [
    "detail panel",
    "inspector",
    "resizable drawer",
    "sticky footer",
    "non-modal drawer",
    "floating drawer",
    "drawer size",
  ],
  imports: [
    "Button",
    "Drawer",
    "DrawerBody",
    "DrawerClose",
    "DrawerContent",
    "DrawerFooter",
    "DrawerHeader",
    "DrawerTitle",
    "DrawerTrigger",
  ],
  usage:
    'export function FilterDrawer() {\n  return (\n    <Drawer>\n      <DrawerTrigger render={<Button variant="outline" />}>Filters</DrawerTrigger>\n      <DrawerContent size="sm" scroll="body">\n        <DrawerHeader>\n          <DrawerTitle>Filters</DrawerTitle>\n        </DrawerHeader>\n        <DrawerBody>As many filters as you like.</DrawerBody>\n        <DrawerFooter>\n          <DrawerClose render={<Button />}>Show results</DrawerClose>\n        </DrawerFooter>\n      </DrawerContent>\n    </Drawer>\n  );\n}',
  examples: [
    "drawer-layout-head-and-foot",
    "drawer-layout-detail",
    "drawer-layout-bar",
    "drawer-layout-floating",
    "drawer-layout-resizable",
    "drawer-layout-nested",
  ],
  notes: [
    {
      id: "page-in-use",
      title: "Leave the page in use",
      text: 'For a record beside the list it comes from, set `modal={false}` and `disablePointerDismissal` on Drawer, and `backdrop="none"` on DrawerContent. A press on another row then changes what the drawer shows and doesn\'t close it. Escape closes it only while the focus is inside. When its title changes, a screen reader hears the new one.',
      code: '<Drawer open={open} onOpenChange={setOpen} modal={false} disablePointerDismissal>\n  <DrawerContent backdrop="none" scroll="body">\n    …\n  </DrawerContent>\n</Drawer>',
    },
    {
      id: "form",
      title: "A form round the body and the buttons",
      text: 'The parts have to stand directly in the drawer\'s column. Give a form around DrawerBody and DrawerFooter `className="contents"`: it then has no box of its own, and still sends its fields.',
    },
    {
      id: "keep-the-width",
      title: "Remember the width",
      text: "`onWidthChange` is called once at the end of a drag, so you can save the width there and pass it as `defaultWidth` the next time.",
    },
  ],
  props: [
    {
      component: "DrawerContent",
      rows: contentProps,
      inherits: {
        text: "The other props of DrawerContent are on the page of",
        label: "Drawer",
        href: "/docs/components/drawer/",
      },
    },
    { component: "DrawerBar", rows: barProps, inherits: renderNote("div") },
    { component: "DrawerBody", rows: { render: renderRow }, inherits: renderNote("div") },
    { component: "DrawerHeader and DrawerFooter", rows: dividedProps },
  ],
  variants: {
    axes: {
      side: ["right", "left", "top", "bottom"],
      size: ["sm", "md", "lg", "xl", "full"],
      variant: ["edge", "floating"],
      backdrop: ["dim", "none"],
      scroll: ["all", "body"],
    },
    except: [
      {
        when: { side: ["top", "bottom"], size: ["sm", "lg", "xl"] },
        why: "It is as high as its content.",
      },
      {
        when: { size: ["full"], variant: ["floating"] },
        why: "It is the edge variant with a gap of 8px round it.",
      },
      {
        when: { size: ["sm", "lg", "xl", "full"], backdrop: ["none"] },
        why: "Drawn once for each side, with md.",
      },
      { when: { variant: ["floating"], backdrop: ["none"] }, why: "Drawn once for each side." },
      { when: { scroll: ["all"], backdrop: ["none"] }, why: "Drawn once for each side." },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Reaches the inner edge of a resizable drawer, after its controls." },
    { keys: "Left, Right", action: "On that edge, move it." },
    { keys: "Home, End", action: "On that edge, the narrowest and the widest." },
    {
      keys: "Escape",
      action: "Closes the drawer. With the page in use, only while the focus is inside.",
    },
  ],
  accessibility:
    "DrawerBar's text names the drawer. A body that scrolls and has nothing to focus becomes a region with that name. The edge of a resizable drawer is a separator that says its width.",
  motion:
    "Slides in as every Drawer does. A floating one, or one with a body, moves aside a little when another opens from it. With reduced motion it is there at once.",
  variables: [
    {
      name: "--glowyx-drawer-layout-bar-height",
      default: "3.5rem",
      description: "The least height of the bar with the title.",
      part: "drawer-bar",
    },
  ],
} as const satisfies Item;
