import { AllergenFilter } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type allergenFilter from "../content/items/allergen-filter.ts";

const diets = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
];

export default function AllergenFilterVariant({
  view,
  mode,
  size,
  state,
}: CombinationOf<typeof allergenFilter>) {
  const isChosen = state === "some";
  return (
    <AllergenFilter
      view={view}
      mode={mode}
      size={size}
      diets={diets}
      defaultValue={isChosen ? { without: ["milk", "nuts"], diets: ["vegetarian"] } : undefined}
      count={isChosen ? { all: 30, fit: 12, unknown: 4 } : { all: 30, fit: 30 }}
      className="w-lg max-w-full"
    />
  );
}
