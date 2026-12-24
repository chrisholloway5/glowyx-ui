import type { SeparatorProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const separatorProps = {
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description:
      "The direction the line runs. Horizontal fills the width, and vertical fills the height of its flex row.",
  },
  variant: {
    type: '"solid" | "dashed" | "fade"',
    default: '"solid"',
    description:
      "How the line is drawn. fade runs out towards the ends, and is solid in forced colours.",
  },
  labelPosition: {
    type: '"start" | "center" | "end"',
    default: '"center"',
    description: "Where words stand, for a line with a SeparatorLabel. See Labelled Separator.",
  },
} satisfies Partial<PropDocs<SeparatorProps>>;

export default {
  kind: "component",
  id: "separator",
  title: "Separator",
  description: "A thin line between sections, across or down.",
  category: "layout",
  keywords: ["divider", "hr", "line", "rule"],
  imports: ["Separator"],
  usage: "export function Divider() {\n  return <Separator />;\n}",
  examples: ["separator-basic"],
  props: [
    {
      component: "Separator",
      rows: separatorProps,
      inherits: everyPropOf("separator", "Base UI Separator"),
    },
  ],
  variants: { axes: { orientation: ["horizontal", "vertical"] } },
  accessibility:
    "It has role separator and its orientation. When it only decorates, aria-hidden takes it out of what screen readers read.",
  variables: [
    {
      name: "--glowyx-separator-size",
      default: "var(--glowyx-line, 1px)",
      description: "How thick the line is.",
    },
    {
      name: "--glowyx-separator-color",
      type: "color",
      default: "var(--border)",
      description: "Its colour.",
    },
  ],
} as const satisfies Item;
