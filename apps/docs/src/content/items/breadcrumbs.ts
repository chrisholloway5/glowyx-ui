import type {
  BreadcrumbsEllipsisOwnProps,
  BreadcrumbsListOwnProps,
  BreadcrumbsOwnProps,
  BreadcrumbsSeparatorProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const breadcrumbsOwnProps: PropDocs<BreadcrumbsOwnProps> = {
  label: {
    type: "string",
    default: '"Breadcrumbs"',
    description: "Accessible name of the navigation landmark.",
  },
};

const breadcrumbsListOwnProps: PropDocs<BreadcrumbsListOwnProps> = {
  size: { type: '"sm" | "md"', default: '"md"', description: "Text of 12 or 14px." },
};

const breadcrumbsSeparatorProps = {
  variant: {
    type: '"arrow" | "slash" | "dot"',
    default: '"arrow"',
    description: "The mark, unless you pass children.",
  },
  children: {
    type: "ReactNode",
    description: "A mark of your own between two items.",
  },
} satisfies Partial<PropDocs<BreadcrumbsSeparatorProps>>;

const breadcrumbsEllipsisOwnProps: PropDocs<BreadcrumbsEllipsisOwnProps> = {
  label: {
    type: "string",
    default: '"More pages"',
    description: "Accessible name of the pages it stands for.",
  },
};

export default {
  kind: "component",
  id: "breadcrumbs",
  title: "Breadcrumbs",
  description: "The trail of pages that leads to the current one.",
  category: "navigation",
  keywords: ["breadcrumb", "trail", "path", "you are here"],
  imports: [
    "Breadcrumbs",
    "BreadcrumbsItem",
    "BreadcrumbsLink",
    "BreadcrumbsList",
    "BreadcrumbsPage",
    "BreadcrumbsSeparator",
  ],
  usage:
    'export function Trail() {\n  return (\n    <Breadcrumbs>\n      <BreadcrumbsList>\n        <BreadcrumbsItem>\n          <BreadcrumbsLink href="/">Home</BreadcrumbsLink>\n        </BreadcrumbsItem>\n        <BreadcrumbsSeparator />\n        <BreadcrumbsItem>\n          <BreadcrumbsLink href="/components/">Components</BreadcrumbsLink>\n        </BreadcrumbsItem>\n        <BreadcrumbsSeparator />\n        <BreadcrumbsItem>\n          <BreadcrumbsPage>Breadcrumbs</BreadcrumbsPage>\n        </BreadcrumbsItem>\n      </BreadcrumbsList>\n    </Breadcrumbs>\n  );\n}',
  examples: ["breadcrumbs-basic", "breadcrumbs-collapsed"],
  props: [
    { component: "Breadcrumbs", rows: breadcrumbsOwnProps, inherits: partsNote },
    { component: "BreadcrumbsList", rows: breadcrumbsListOwnProps },
    { component: "BreadcrumbsSeparator", rows: breadcrumbsSeparatorProps },
    { component: "BreadcrumbsEllipsis", rows: breadcrumbsEllipsisOwnProps },
  ],
  // Breadcrumbs: folding and menus shows its sizes and marks.
  variants: null,
  keyboard: [{ keys: "Tab", action: "Moves between the links in the trail." }],
  accessibility:
    'Breadcrumbs is a navigation landmark named "Breadcrumbs" (set label to rename it) holding an ordered list. BreadcrumbsPage marks the current page with aria-current. Separators are hidden from screen readers, and their arrows point the other way in right-to-left pages.',
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-breadcrumbs-gap",
      default: "0.375rem",
      description: "Between the steps and their arrows.",
      part: "breadcrumbs-list",
    },
    {
      name: "--glowyx-breadcrumbs-text",
      default: "0.875rem",
      description: "The text.",
      part: "breadcrumbs-list",
    },
  ],
} as const satisfies Item;
