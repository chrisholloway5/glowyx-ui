import type { CardProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const cardProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<CardProps>>;

export default {
  kind: "component",
  id: "card",
  title: "Card",
  description:
    "A surface for grouping related content, with header, title, description, action, content and footer parts.",
  category: "data-display",
  keywords: ["panel", "tile", "box", "surface", "container"],
  imports: ["Card", "CardContent", "CardDescription", "CardHeader", "CardTitle"],
  usage:
    "export function PlanCard() {\n  return (\n    <Card>\n      <CardHeader>\n        <CardTitle render={<h2 />}>Pro plan</CardTitle>\n        <CardDescription>For teams that ship every week.</CardDescription>\n      </CardHeader>\n      <CardContent>Unlimited projects and priority support.</CardContent>\n    </Card>\n  );\n}",
  examples: ["card-basic", "card-team"],
  props: [
    {
      component: "Card",
      rows: cardProps,
      inherits: {
        ...renderNote("div"),
        text: "Every part takes these and any div attribute. More on render in",
      },
    },
  ],
  // What it holds makes its look: the examples show the parts.
  variants: null,
  accessibility:
    "Every part is a div. Render CardTitle as a heading at the level that fits your page, for example render={<h2 />}, so the card appears in the page outline.",
  variables: [
    {
      name: "--glowyx-card-radius",
      type: "radius",
      default: "var(--glowyx-radius-card, calc(var(--radius) * 1.25))",
      description: "The corner.",
    },
    {
      name: "--glowyx-card-pad",
      default: "var(--glowyx-pad-card, 1.5rem)",
      description: "The space inside, on all four sides.",
      part: ["card-header", "card-content", "card-footer"],
    },
    {
      name: "--glowyx-card-gap",
      default: "1.25rem",
      description: "Between header, content and footer.",
    },
    {
      name: "--glowyx-card-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around it; 0px takes it away.",
    },
    {
      name: "--glowyx-card-title-text",
      default: "1.125rem",
      description: "The title's text.",
      part: "card-title",
    },
    {
      name: "--glowyx-card-title-weight",
      type: "number",
      default: "600",
      description: "How bold the title is.",
      part: "card-title",
    },
  ],
} as const satisfies Item;
