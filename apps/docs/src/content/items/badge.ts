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
} as const satisfies Item;
