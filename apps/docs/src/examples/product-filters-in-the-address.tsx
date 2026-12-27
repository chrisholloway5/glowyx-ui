"use client";

import {
  addressField,
  ProductFilterApplied,
  ProductFilterClear,
  ProductFilterGroup,
  ProductFilterOption,
  ProductFilters,
  useAddressState,
} from "glowyx-ui";

const fields = {
  room: addressField.list([]),
  rating: addressField.list([]),
};

export default function ProductFiltersInTheAddress() {
  // With "push" the Back button of the browser takes the last filter off again.
  const [filters, setFilters] = useAddressState(fields, { prefix: "lamps-", history: "push" });
  return (
    <ProductFilters
      value={filters}
      onValueChange={(next) => setFilters(next)}
      className="flex w-full max-w-64 flex-col"
    >
      <ProductFilterGroup name="room" label="Room">
        <ProductFilterOption value="kitchen">Kitchen</ProductFilterOption>
        <ProductFilterOption value="living-room">Living room</ProductFilterOption>
        <ProductFilterOption value="reading-corner" indent={1}>
          Reading corner
        </ProductFilterOption>
        <ProductFilterOption value="bedroom">Bedroom</ProductFilterOption>
      </ProductFilterGroup>
      <ProductFilterGroup name="rating" label="Rating" type="single">
        <ProductFilterOption value="">Any</ProductFilterOption>
        <ProductFilterOption value="4">4 stars and more</ProductFilterOption>
        <ProductFilterOption value="3">3 stars and more</ProductFilterOption>
      </ProductFilterGroup>
      <ProductFilterApplied className="border-t pt-4">
        <ProductFilterClear />
      </ProductFilterApplied>
    </ProductFilters>
  );
}
