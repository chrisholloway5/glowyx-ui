import { ProductCompare } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type productCompare from "../content/items/product-compare.ts";

const items = [
  { id: "a", name: "Arlo" },
  { id: "b", name: "Bern" },
];

const groups = (isFolded: boolean) => [
  {
    label: "Light",
    rows: [
      { label: "Brightness", values: { a: "450 lm", b: "800 lm" } },
      { label: "Dimmer", values: { a: true, b: false } },
    ],
  },
  {
    label: "Body",
    defaultOpen: !isFolded,
    rows: [
      { label: "Weight", better: "low" as const, values: { a: 1.4, b: 2.1 } },
      { label: "Cable", values: { a: "2 m", b: "2 m" } },
    ],
  },
];

export default function ProductCompareVariant({
  density,
  highlight,
  state,
}: CombinationOf<typeof productCompare>) {
  return (
    <ProductCompare
      // The place in the table of variants gives each its own name.
      label={`Two lamps, ${density}, ${highlight}, ${state}`}
      className="w-72"
      density={density}
      highlight={highlight === "one column" ? "b" : null}
      items={state === "one product" ? items.slice(1) : items}
      groups={groups(state === "folded group")}
      differencesOnly={state === "only differences"}
      locale="en-IE"
    />
  );
}
