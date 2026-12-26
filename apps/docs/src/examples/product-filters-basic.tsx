"use client";

import {
  ProductFilterGroup,
  ProductFilterOption,
  ProductFilters,
  type ProductFiltersValue,
  RangeFilter,
  RangeFilterFields,
  RangeFilterSlider,
} from "glowyx-ui";
import { useState } from "react";

const euros = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export default function ProductFiltersBasic() {
  const [filters, setFilters] = useState<ProductFiltersValue>({ brand: ["norrvik"] });
  return (
    <ProductFilters value={filters} onValueChange={setFilters} className="w-full max-w-64">
      <ProductFilterGroup name="brand" label="Brand">
        <ProductFilterOption value="fernhill" count={12}>
          Fernhill
        </ProductFilterOption>
        <ProductFilterOption value="norrvik" count={8}>
          Norrvik
        </ProductFilterOption>
        <ProductFilterOption value="osterley" count={3}>
          Osterley & Daughters
        </ProductFilterOption>
        <ProductFilterOption value="tideline" count={0}>
          Tideline
        </ProductFilterOption>
      </ProductFilterGroup>
      <ProductFilterGroup name="size" label="Size" look="chips">
        <ProductFilterOption value="s">S</ProductFilterOption>
        <ProductFilterOption value="m">M</ProductFilterOption>
        <ProductFilterOption value="l">L</ProductFilterOption>
        <ProductFilterOption value="xl">XL</ProductFilterOption>
      </ProductFilterGroup>
      <ProductFilterGroup
        name="price"
        label="Price"
        type="range"
        format={([from, to]) =>
          from === null
            ? `Up to ${euros.format(to ?? 0)}`
            : to === null
              ? `From ${euros.format(from)}`
              : `${euros.format(from)} – ${euros.format(to)}`
        }
      >
        {(price) => (
          <RangeFilter
            {...price}
            min={0}
            max={200}
            step={5}
            format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
            locale="en-IE"
          >
            <RangeFilterSlider />
            <RangeFilterFields />
          </RangeFilter>
        )}
      </ProductFilterGroup>
    </ProductFilters>
  );
}
