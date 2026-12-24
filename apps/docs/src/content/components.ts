import { items } from "../lists/items.ts";
import type { ChartItem, ComponentItem, DrawnItem, EffectItem } from "./item.ts";
import type { Category, ComponentDoc } from "./types.ts";

export { chartColoursCode, chartColoursNote } from "./shared/charts.ts";
export { partsNote, renderNote } from "./shared/parts.ts";

/** The order and the groups the pages have until they follow the entries' own categories. */
const order = [
  "button",
  "input",
  "textarea",
  "label",
  "field",
  "form",
  "checkbox",
  "radio-group",
  "switch",
  "slider",
  "select",
  "combobox",
  "toggle",
  "toggle-group",
  "number-field",
  "avatar",
  "badge",
  "card",
  "table",
  "kbd",
  "separator",
  "skeleton",
  "progress",
  "spinner",
  "alert",
  "toast",
  "dialog",
  "alert-dialog",
  "drawer",
  "popover",
  "tooltip",
  "preview-card",
  "menu",
  "context-menu",
  "tabs",
  "accordion",
  "collapsible",
  "breadcrumbs",
  "pagination",
  "scroll-area",
  "gradient-text",
  "aurora",
  "line-chart",
  "bar-chart",
  "donut-chart",
  "sparkline",
];
const groups: Partial<Record<DrawnItem["category"], Category>> = {
  feedback: "overlays",
  layout: "navigation",
};
const dataDisplay = ["separator", "skeleton", "progress", "spinner"];

const asComponentDoc = ({ id, ...item }: ComponentItem | ChartItem | EffectItem): ComponentDoc => ({
  ...item,
  slug: id,
  registryName: id,
  category: dataDisplay.includes(id)
    ? "data-display"
    : (groups[item.category] ?? (item.category as Category)),
});

export const componentDocs: ComponentDoc[] = items
  .flatMap((item) =>
    item.kind === "component" || item.kind === "chart" || item.kind === "effect" ? [item] : [],
  )
  .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
  .map(asComponentDoc);
