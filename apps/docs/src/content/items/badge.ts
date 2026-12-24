import type { BadgeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const badgeProps: PropDocs<BadgeOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "info" | "success" | "warning" | "error"',
    default: '"default"',
    description:
      "The look. The four statuses use the same colours as Alert; outline draws only a border. A failure is error here: destructive is the look of a Button or MenuItem that deletes something.",
  },
};

export default {
  kind: "component",
  id: "badge",
  title: "Badge",
  description: "A short label for a status, a count or a category. It stays on one line.",
  category: "data-display",
  keywords: ["tag", "chip", "pill", "status", "count"],
  imports: ["Badge"],
  usage: 'export function PaidBadge() {\n  return <Badge variant="success">Paid</Badge>;\n}',
  examples: ["badge-variants"],
  props: [{ component: "Badge", rows: badgeProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      variant: ["default", "secondary", "outline", "info", "success", "warning", "error"],
    },
  },
  accessibility:
    "A badge is plain text. Its colour adds meaning but can't carry it alone, so say the status in its words.",
  variables: [
    {
      name: "--glowyx-badge-radius",
      type: "radius",
      default: "var(--glowyx-radius-chip, calc(var(--radius) * 4))",
      description: "The corner.",
    },
    {
      name: "--glowyx-badge-height",
      default: "revert-layer",
      description: "The height; by itself it goes by the text.",
    },
    { name: "--glowyx-badge-pad", default: "0.5rem", description: "The space at the sides." },
    { name: "--glowyx-badge-text", default: "0.75rem", description: "The text." },
    {
      name: "--glowyx-badge-weight",
      type: "number",
      default: "500",
      description: "How bold the text is.",
    },
    {
      name: "--glowyx-badge-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around it.",
    },
  ],
} as const satisfies Item;
