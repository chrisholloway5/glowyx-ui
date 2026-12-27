"use client";

import { ProductFilterGroup, ProductFilterOption, ProductFilters } from "glowyx-ui";

const first = [
  "Amber",
  "Birch",
  "Coast",
  "Dale",
  "Elm",
  "Fern",
  "Grove",
  "Hazel",
  "Iris",
  "Juniper",
];
const second = ["bank", "brook", "field", "gate", "holm", "ley", "mere", "stead", "ton", "wick"];
const third = ["", " & Sons"];

/** Two hundred brands, those with the most products first. */
const brands = third.flatMap((end, block) =>
  second.flatMap((tail, row) =>
    first.map((head, column) => ({
      name: `${head}${tail}${end}`,
      count: 240 - block * 100 - row * 10 - column,
    })),
  ),
);

export default function ProductFiltersManyOptions() {
  return (
    <ProductFilters defaultValue={{ brand: ["Hazelwick"] }} className="w-full max-w-64">
      <ProductFilterGroup name="brand" label="Brand" maxVisible={6}>
        {brands.map(({ name, count }) => (
          <ProductFilterOption key={name} value={name} count={count}>
            {name}
          </ProductFilterOption>
        ))}
      </ProductFilterGroup>
    </ProductFilters>
  );
}
