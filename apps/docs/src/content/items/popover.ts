import type { PopoverContentProps, PopoverProps, PopoverTriggerProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import {
  alignRow,
  collisionPaddingRow,
  containerRow,
  sideOffsetRow,
  sideRow,
} from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const popoverProps: PropDocs<
  Pick<PopoverProps, "open" | "defaultOpen" | "onOpenChange" | "modal">
> = {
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
  modal: {
    type: 'boolean | "trap-focus"',
    default: "false",
    description:
      'true blocks outside presses and scrolling while it is open; "trap-focus" leaves the page in use. Both keep Tab inside only when the popover has a PopoverClose: without one, Tab leaves and the popover closes.',
  },
};

const popoverTriggerProps: PropDocs<Pick<PopoverTriggerProps, "openOnHover" | "delay">> = {
  openOnHover: {
    type: "boolean",
    default: "false",
    description: "Also opens it when the pointer rests on the trigger.",
  },
  delay: {
    type: "number",
    default: "300",
    description: "How long the pointer rests on the trigger before it opens, in milliseconds.",
  },
};

const popoverContentProps: PropDocs<
  Pick<PopoverContentProps, "side" | "sideOffset" | "align" | "collisionPadding" | "container">
> = {
  side: {
    ...sideRow("the popover", "the trigger"),
    description:
      'Which side of the trigger the popover opens on. "left" and "right" suit wide screens: a phone has little room beside the trigger.',
  },
  sideOffset: sideOffsetRow("the popover", "the trigger"),
  align: alignRow("the popover", "the trigger"),
  collisionPadding: collisionPaddingRow("the popover"),
  container: containerRow("the popover"),
};

export default {
  kind: "component",
  id: "popover",
  title: "Popover",
  description: "Extra content or controls in a panel that opens from a button.",
  category: "overlays",
  keywords: ["popup", "floating panel", "popper", "dropdown panel"],
  imports: [
    "Button",
    "Popover",
    "PopoverClose",
    "PopoverContent",
    "PopoverDescription",
    "PopoverTitle",
    "PopoverTrigger",
  ],
  usage:
    'export function InvitePopover() {\n  return (\n    <Popover>\n      <PopoverTrigger render={<Button variant="outline" />}>Invite</PopoverTrigger>\n      <PopoverContent>\n        <PopoverTitle>Invite people</PopoverTitle>\n        <PopoverDescription>They get an email with a link to this project.</PopoverDescription>\n        <PopoverClose render={<Button />}>Send invite</PopoverClose>\n      </PopoverContent>\n    </Popover>\n  );\n}',
  examples: ["popover-basic"],
  props: [
    {
      component: "Popover",
      rows: popoverProps,
      inherits: {
        text: "For the other props of Popover and its parts, see",
        label: "Base UI Popover",
        href: baseUi("popover"),
      },
    },
    { component: "PopoverTrigger", rows: popoverTriggerProps },
    { component: "PopoverContent", rows: popoverContentProps },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    {
      keys: "Enter or Space",
      action: "On the trigger, opens the popover and moves focus into it.",
    },
    { keys: "Escape", action: "Closes it and returns focus to the trigger." },
  ],
  accessibility:
    "Read as a dialog named by PopoverTitle. With openOnHover it also opens on hover. Keyboard and touch users open it by pressing the trigger. PopoverDescription is a paragraph: to put a list or several paragraphs in it, pass render={<div />}. Focus moves to the first control, so a popover with a long text above its only button opens scrolled to the end. To open it at the beginning, give PopoverTitle a ref and tabIndex={-1}, and pass the ref to PopoverContent as initialFocus.",
  motion: "The popover fades and scales in over 150 ms; with reduced motion it appears at once.",
  variables: [
    {
      name: "--glowyx-popover-radius",
      type: "radius",
      default: "var(--glowyx-radius-popup, var(--radius))",
      description: "The corner.",
      part: "popover-content",
    },
    {
      name: "--glowyx-popover-width",
      default: "18rem",
      description: "The width.",
      part: "popover-content",
    },
    {
      name: "--glowyx-popover-pad",
      default: "1rem",
      description: "The space inside.",
      part: "popover-content",
    },
    {
      name: "--glowyx-popover-shadow",
      type: "shadow",
      default: "0 12px 32px oklch(0.18 0.02 265 / 0.2)",
      description: "The shadow.",
      part: "popover-content",
    },
  ],
} as const satisfies Item;
