import { ProductFilterGroup, ProductFilterOption, ProductFilters } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type productFilters from "../content/items/product-filters.ts";

const colours = [
  ["White", "#fbfaf7"],
  ["Sand", "#d9c7a7"],
  ["Moss", "#5f7355"],
  ["Slate", "#56616c"],
  ["Rust", "#a4502f"],
  ["Night", "#1d2233"],
  ["Butter", "#f3dc8c"],
  ["Berry", "#7d2a4d"],
] as const;

export default function ProductFiltersVariant({
  look,
  type,
  state,
}: CombinationOf<typeof productFilters>) {
  return (
    <ProductFilters
      defaultValue={{ colour: type === "single" ? ["Moss"] : ["Moss", "Rust"] }}
      className="w-64 max-w-full"
    >
      <ProductFilterGroup
        name="colour"
        label="Colour"
        type={type}
        look={look}
        defaultOpen={state !== "closed"}
        maxVisible={state === "folded options" ? 3 : 8}
        searchable={state === "with search"}
      >
        {colours.map(([name, color], index) => (
          <ProductFilterOption
            key={name}
            value={name}
            color={look === "chips" ? undefined : color}
            count={state === "nothing left" ? 0 : 24 - index * 3}
          >
            {name}
          </ProductFilterOption>
        ))}
      </ProductFilterGroup>
    </ProductFilters>
  );
}
