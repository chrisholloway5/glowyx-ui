"use client";

import {
  ProductFilterApplied,
  ProductFilterClear,
  ProductFilterGroup,
  ProductFilterOption,
  ProductFilters,
  type ProductFiltersValue,
} from "glowyx-ui";
import { useState } from "react";

const sheets = [
  { name: "Harbour sheet", material: "linen", colour: "sand" },
  { name: "Quarry sheet", material: "linen", colour: "slate" },
  { name: "Meadow sheet", material: "linen", colour: "moss" },
  { name: "Morning sheet", material: "cotton", colour: "white" },
  { name: "Ferry sheet", material: "cotton", colour: "slate" },
  { name: "Orchard sheet", material: "cotton", colour: "moss" },
  { name: "Lantern sheet", material: "satin", colour: "white" },
  { name: "Dune sheet", material: "satin", colour: "sand" },
  { name: "Winter sheet", material: "flannel", colour: "slate" },
];
const materials = { linen: "Linen", cotton: "Cotton", satin: "Satin", flannel: "Flannel" };
const colours = {
  white: { name: "White", color: "#fbfaf7" },
  sand: { name: "Sand", color: "#d9c7a7" },
  moss: { name: "Moss", color: "#5f7355" },
  slate: { name: "Slate", color: "#56616c" },
};

export default function ProductFiltersApplied() {
  const [filters, setFilters] = useState<ProductFiltersValue>({
    material: ["linen", "cotton"],
    colour: ["moss"],
  });
  const fits = (group: "material" | "colour", sheet: (typeof sheets)[number]) => {
    const chosen = filters[group] ?? [];
    return chosen.length === 0 || chosen.some((one) => one === sheet[group]);
  };
  // What there would be with an option, given what is chosen in the other group.
  const count = (group: "material" | "colour", option: string) => {
    const other = group === "material" ? "colour" : "material";
    return sheets.filter((sheet) => sheet[group] === option && fits(other, sheet)).length;
  };
  const found = sheets.filter((sheet) => fits("material", sheet) && fits("colour", sheet));

  return (
    <ProductFilters
      value={filters}
      onValueChange={setFilters}
      results={found.length}
      className="@container w-full"
    >
      <div className="flex flex-col gap-x-8 gap-y-4 @lg:flex-row">
        <div className="w-full shrink-0 @lg:w-48">
          <ProductFilterGroup name="material" label="Material">
            {Object.entries(materials).map(([value, name]) => (
              <ProductFilterOption key={value} value={value} count={count("material", value)}>
                {name}
              </ProductFilterOption>
            ))}
          </ProductFilterGroup>
          <ProductFilterGroup name="colour" label="Colour" look="swatches">
            {Object.entries(colours).map(([value, { name, color }]) => (
              <ProductFilterOption
                key={value}
                value={value}
                color={color}
                count={count("colour", value)}
              >
                {name}
              </ProductFilterOption>
            ))}
          </ProductFilterGroup>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4 pt-3">
          <ProductFilterApplied>
            <ProductFilterClear />
          </ProductFilterApplied>
          <ul className="grid content-start gap-2 text-sm @2xl:grid-cols-2">
            {found.map(({ name, material, colour }) => (
              <li key={name} className="rounded-md border p-3">
                <p className="font-medium">{name}</p>
                <p className="text-muted-foreground">
                  {materials[material as keyof typeof materials]},{" "}
                  {colours[colour as keyof typeof colours].name.toLowerCase()}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </ProductFilters>
  );
}
