import type { CollapsibleContentProps, CollapsibleProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { panelClassNameRow } from "../shared/panels.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const collapsibleProps = {
  open: {
    type: "boolean",
    description: "Whether the content is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether the content starts open, when you do not control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Called with the new state when the content opens or closes.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Dims the trigger and keeps the content from opening or closing.",
  },
} satisfies Partial<PropDocs<CollapsibleProps>>;

const collapsibleContentProps = {
  className: panelClassNameRow,
  keepMounted: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the content in the page, hidden, while it is closed. Form fields in it are then still sent with their form.",
  },
  hiddenUntilFound: {
    type: "boolean",
    default: "false",
    description:
      "Keeps closed content in the page, hidden until found, so find in page reaches its text. Form fields in it are then still sent with their form.",
  },
} satisfies Partial<PropDocs<CollapsibleContentProps>>;

export default {
  kind: "component",
  id: "collapsible",
  title: "Collapsible",
  description: "One section that opens and closes from a trigger.",
  category: "navigation",
  keywords: ["disclosure", "collapse", "show more", "expandable", "details"],
  imports: ["Button", "Collapsible", "CollapsibleContent", "CollapsibleTrigger"],
  usage:
    'export function OrderItems() {\n  return (\n    <Collapsible>\n      <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>Show items</CollapsibleTrigger>\n      <CollapsibleContent>Notebook, pen set and desk lamp.</CollapsibleContent>\n    </Collapsible>\n  );\n}',
  examples: ["collapsible-basic"],
  props: [
    {
      component: "Collapsible",
      rows: collapsibleProps,
      inherits: everyPropOf("collapsible", "Base UI Collapsible"),
    },
    { component: "CollapsibleContent", rows: collapsibleContentProps },
  ],
  variants: { axes: { open: ["closed", "open"], state: ["default", "disabled"] } },
  keyboard: [{ keys: "Enter or Space", action: "Opens or closes the content." }],
  accessibility:
    "The trigger is a button that tells screen readers whether the content is open. Name it after what it shows; its name needn't change when it opens. Closed content leaves the page, and its form fields leave the form with it. With keepMounted or hiddenUntilFound they are still sent with it. If the first invalid field is among them, the content opens and the field takes the focus.",
  motion:
    "The content opens and closes over 150 ms; with reduced motion it appears and goes at once.",
} as const satisfies Item;
