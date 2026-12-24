import type {
  DisabledReasonProps,
  TooltipContentProps,
  TooltipShortcutProps,
  TooltipTitleProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const tooltipContentProps: PropDocs<Pick<TooltipContentProps, "variant" | "size">> = {
  variant: {
    type: '"inverted" | "surface"',
    default: '"inverted"',
    description:
      "inverted is a dark label on a light page and a light one on a dark page. surface looks like a Popover, for two lines or a small picture.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "The size of the text and the room around it. md suits two lines.",
  },
};

const disabledReasonProps: PropDocs<
  Pick<
    DisabledReasonProps,
    | "reason"
    | "children"
    | "side"
    | "align"
    | "variant"
    | "size"
    | "container"
    | "open"
    | "defaultOpen"
    | "onOpenChange"
  >
> = {
  reason: {
    type: "string | false | null | undefined",
    description:
      "Why the control can't be used now, in a short sentence. While there is one, the control is disabled. Without one it works as if nothing were round it.",
  },
  children: {
    type: "ReactElement",
    description:
      "One Button, link or menu trigger. A component of your own has to pass its props and its ref on to its element.",
  },
  side: {
    type: '"top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"',
    default: '"top"',
    description:
      "The side of the control it shows on. It moves to the other side if there is no room.",
  },
  align: {
    type: '"start" | "center" | "end"',
    default: '"center"',
    description: "How it lines up with the control along that side.",
  },
  variant: { ...tooltipContentProps.variant, description: "As on TooltipContent." },
  size: { ...tooltipContentProps.size, description: "As on TooltipContent." },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject | null",
    default: "document.body",
    description: "Where the reason's tooltip is rendered, such as a shadow root.",
  },
  open: {
    type: "boolean",
    description: "Whether the reason shows. Without it, hovering, focusing and pressing decide.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the reason shows at first.",
  },
  onOpenChange: {
    type: "(open: boolean) => void",
    description: "Called when the reason is about to show or go away.",
  },
};

const partProps = { render: renderRow, className: classNameRow } satisfies PropDocs<
  Pick<TooltipTitleProps & TooltipShortcutProps, "render" | "className">
>;

export default {
  kind: "component",
  id: "tooltip-extras",
  title: "Tooltip: arrow, shortcut and reasons",
  description: "An arrow, a shortcut, a second line, and the reason why a button is disabled.",
  category: "overlays",
  keywords: [
    "disabled button tooltip",
    "why is it disabled",
    "tooltip arrow",
    "keyboard shortcut",
    "rich tooltip",
    "follow the cursor",
  ],
  imports: ["Button", "DisabledReason"],
  usage:
    'export function PublishButton({ title }: { title: string }) {\n  return (\n    <DisabledReason reason={title === "" && "Add a title first."}>\n      <Button type="submit">Publish</Button>\n    </DisabledReason>\n  );\n}',
  examples: [
    "tooltip-extras-reason",
    "tooltip-extras-arrow",
    "tooltip-extras-shortcut",
    "tooltip-extras-two-lines",
    "tooltip-extras-follow",
  ],
  exampleTitles: {
    "tooltip-extras-reason": "The reason why a button is disabled",
    "tooltip-extras-arrow": "An arrow on each side",
    "tooltip-extras-shortcut": "A shortcut beside the name",
    "tooltip-extras-two-lines": "A title and a sentence",
    "tooltip-extras-follow": "Following the pointer",
  },
  notes: [
    {
      id: "reason",
      title: "Leave out disabled",
      text: "`DisabledReason` disables the button itself while there is a `reason`, so the button needs no `disabled` of its own. If it has one, the reason overrules it, because a button that the browser disables can't be reached with the keyboard. With no `reason`, the button's own `disabled` counts again.",
    },
    {
      id: "check",
      title: "Check it again where it counts",
      text: "A disabled button is a hint for people, not a lock. Check on the server that what it does is allowed.",
    },
    {
      id: "length",
      title: "Keep it short",
      text: "A tooltip of more than three lines is hard to read, and it goes away when the pointer does. Use a Popover for that, and for anything with a link or a button in it: nothing in a tooltip can be pressed.",
    },
  ],
  props: [
    { component: "DisabledReason", rows: disabledReasonProps },
    { component: "TooltipContent", rows: tooltipContentProps },
    {
      component: "TooltipArrow",
      rows: { className: classNameRow },
      inherits: everyPropOf("tooltip", "Base UI Tooltip.Arrow"),
    },
    { component: "TooltipTitle", rows: partProps, inherits: renderNote("div") },
    { component: "TooltipShortcut", rows: partProps, inherits: renderNote("kbd") },
  ],
  // The arrow, the title and the shortcut are parts that are put in, not props.
  picture: { hover: "Publish" },
  variants: {
    axes: {
      content: ["text", "title-and-text", "shortcut"],
      variant: ["inverted", "surface"],
      size: ["sm", "md"],
      arrow: [false, true],
    },
    except: [
      {
        when: { content: ["title-and-text"], size: ["sm"] },
        why: "Two lines need the larger text to be read as a title and a sentence.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the control, and shows its reason or its tooltip." },
    {
      keys: "Enter or Space",
      action: "On a control with a reason, shows the reason and does nothing else.",
    },
    { keys: "Escape", action: "Hides it. Focus stays on the control." },
  ],
  accessibility:
    "A control in DisabledReason stays in the Tab order with aria-disabled, and the reason is its description, so a screen reader says the name, that it is unavailable, and why. A tap shows the reason too, and a second tap or a press elsewhere hides it. Other tooltips stay visual labels that screen readers don't read: give an icon button an aria-label, and a trigger with a TooltipShortcut an aria-keyshortcuts with the same keys. In forced colours the tooltip and its arrow have an outline.",
  motion:
    "They fade and scale in over 150 ms, as every tooltip does. With reduced motion they appear at once.",
} as const satisfies Item;
