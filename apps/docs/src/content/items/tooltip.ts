import type {
  TooltipContentProps,
  TooltipProps,
  TooltipProviderProps,
  TooltipTriggerProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi } from "../shared/parts.ts";
import { alignRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const tooltipProviderProps: PropDocs<
  Pick<TooltipProviderProps, "delay" | "closeDelay" | "timeout">
> = {
  delay: {
    type: "number",
    description:
      "How long the pointer rests on a trigger before its tooltip opens, in milliseconds. A trigger's own delay wins.",
  },
  closeDelay: {
    type: "number",
    description:
      "How long a tooltip stays after the pointer leaves, in milliseconds. A trigger's own closeDelay wins.",
  },
  timeout: {
    type: "number",
    default: "400",
    description:
      "How long after one tooltip closes the next opens at once, in milliseconds. This is what makes a row of tooltips feel like one.",
  },
};

const tooltipProps: PropDocs<
  Pick<TooltipProps, "open" | "defaultOpen" | "onOpenChange" | "disabled">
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
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops it opening. The trigger itself stays enabled.",
  },
};

const tooltipTriggerProps: PropDocs<Pick<TooltipTriggerProps, "delay" | "closeDelay">> = {
  delay: {
    type: "number",
    default: "600",
    description:
      "How long the pointer rests on the trigger before it opens, in milliseconds. Wins over the provider's.",
  },
  closeDelay: {
    type: "number",
    default: "0",
    description:
      "How long it stays after the pointer leaves, in milliseconds. Wins over the provider's.",
  },
};

const tooltipContentProps: PropDocs<
  Pick<TooltipContentProps, "variant" | "size" | "side" | "sideOffset" | "align" | "container">
> = {
  variant: {
    type: '"inverted" | "surface"',
    default: '"inverted"',
    description: "Dark on light, or a surface like a card.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"sm"',
    description: "The size of the text and the room around it. md suits two lines.",
  },
  side: sideRow("the tooltip", "the trigger", '"top"'),
  sideOffset: { ...sideOffsetRow("the tooltip", "the trigger"), default: "8" },
  align: alignRow("the tooltip", "the trigger"),
  container: containerRow("the tooltip"),
};

export default {
  kind: "component",
  id: "tooltip",
  title: "Tooltip",
  description: "A short visual label that appears when a control is hovered or focused.",
  category: "overlays",
  keywords: ["hint", "hover text", "title text", "help text"],
  imports: ["Button", "Tooltip", "TooltipContent", "TooltipTrigger"],
  usageImports: [{ from: "lucide-react", names: ["Plus"] }],
  usage:
    'export function AddItem() {\n  return (\n    <Tooltip>\n      <TooltipTrigger render={<Button size="icon" variant="outline" aria-label="Add item" />}>\n        <Plus aria-hidden="true" />\n      </TooltipTrigger>\n      <TooltipContent>Add item</TooltipContent>\n    </Tooltip>\n  );\n}',
  examples: ["tooltip-basic", "tooltip-disabled", "tooltip-toolbar"],
  props: [
    { component: "TooltipProvider", rows: tooltipProviderProps },
    {
      component: "Tooltip",
      rows: tooltipProps,
      inherits: {
        text: "For the other props of Tooltip and its parts, see",
        label: "Base UI Tooltip",
        href: baseUi("tooltip"),
      },
    },
    { component: "TooltipTrigger", rows: tooltipTriggerProps },
    { component: "TooltipContent", rows: tooltipContentProps },
  ],
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "Tab", action: "To the trigger, shows the tooltip." },
    { keys: "Escape", action: "Hides it." },
  ],
  accessibility:
    "A tooltip is a visual label only: screen readers don't read it, and touch screens never show it. Give an icon-only trigger an aria-label with the same words. Keep a tooltip to a few words, and never put the only copy of something in one. A disabled Button can't be reached with the keyboard, and its tooltip mostly doesn't show on hover either. With focusableWhenDisabled it stays in the tab order, and its tooltip shows on hover and on keyboard focus. Put the reason in visible text as well, and point the button's aria-describedby at it.",
  motion: "The tooltip fades and scales in over 150 ms; with reduced motion it appears at once.",
  variables: [
    {
      name: "--glowyx-tooltip-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner.",
      part: "tooltip-content",
    },
    {
      name: "--glowyx-tooltip-pad",
      default: "0.625rem",
      description: "The space at the sides.",
      part: "tooltip-content",
    },
    {
      name: "--glowyx-tooltip-text",
      default: "0.75rem",
      description: "The text.",
      part: "tooltip-content",
    },
    {
      name: "--glowyx-tooltip-bg",
      type: "color",
      default: "var(--foreground)",
      description: "The fill.",
      part: "tooltip-content",
    },
    {
      name: "--glowyx-tooltip-fg",
      type: "color",
      default: "var(--background)",
      description: "The text's colour; keep it 4.5:1 from the fill.",
      part: "tooltip-content",
    },
  ],
} as const satisfies Item;
