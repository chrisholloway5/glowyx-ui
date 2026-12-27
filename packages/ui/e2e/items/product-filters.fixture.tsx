import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerTitle,
  DrawerTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  ProductFilterApplied,
  ProductFilterApply,
  ProductFilterClear,
  ProductFilterGroup,
  ProductFilterOption,
  ProductFilters,
  type ProductFiltersValue,
  RangeFilter,
  RangeFilterFields,
  RangeFilterSlider,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const brands = Array.from({ length: 30 }, (_, index) => `Brand ${index + 1}`);

const optionsOf = (names: readonly string[], count?: number) =>
  names.map((name) => (
    <ProductFilterOption key={name} value={name.toLowerCase().replace(" ", "-")} count={count}>
      {name}
    </ProductFilterOption>
  ));

const chips = (
  <ProductFilterApplied>
    <ProductFilterClear />
  </ProductFilterApplied>
);

const euros = ([from, to]: readonly [number | null, number | null]) =>
  `€${from ?? 0} – ${to === null ? "…" : `€${to}`}`;

function Side() {
  const [value, setValue] = useState<ProductFiltersValue>({
    material: ["linen", "cotton", "wool"],
  });
  const [calls, setCalls] = useState(0);
  return (
    <ProductFilters
      value={value}
      onValueChange={(next) => {
        setValue(next);
        setCalls((last) => last + 1);
      }}
    >
      {chips}
      <ProductFilterGroup name="material" label="Material">
        {optionsOf(["Linen", "Cotton", "Wool"], 12)}
        {optionsOf(["Silk"], 0)}
      </ProductFilterGroup>
      <ProductFilterGroup name="brand" label="Brand" maxVisible={4}>
        {optionsOf(brands)}
      </ProductFilterGroup>
      <ProductFilterGroup name="rating" label="Rating" type="single">
        <ProductFilterOption value="">Any</ProductFilterOption>
        {optionsOf(["Four stars"], 5)}
        {optionsOf(["Three stars"], 9)}
      </ProductFilterGroup>
      <ProductFilterGroup name="price" label="Price" type="range" format={euros}>
        {(price) => (
          <RangeFilter {...price} min={0} max={200} step={10}>
            <RangeFilterSlider />
            <RangeFilterFields />
          </RangeFilter>
        )}
      </ProductFilterGroup>
      <output id="side-value">{JSON.stringify(value)}</output>
      <output id="side-calls">{calls}</output>
    </ProductFilters>
  );
}

function InADrawer() {
  const [value, setValue] = useState<ProductFiltersValue>({ size: ["m"] });
  const [draft, setDraft] = useState(value);
  return (
    <ProductFilters value={value} onValueChange={setValue}>
      <Drawer onOpenChange={() => setDraft(value)}>
        <DrawerTrigger render={<Button />}>Filters</DrawerTrigger>
        <DrawerContent size="sm" scroll="body">
          <ProductFilters
            mode="apply"
            value={value}
            onValueChange={setValue}
            onDraftChange={setDraft}
            results={(draft.size?.length ?? 0) * 10}
            className="flex min-h-0 flex-1 flex-col"
          >
            <DrawerTitle>Filters</DrawerTitle>
            <DrawerBody>
              <ProductFilterGroup name="size" label="Size" look="chips">
                {optionsOf(["S", "M", "L"])}
              </ProductFilterGroup>
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose render={<ProductFilterApply />} />
            </DrawerFooter>
          </ProductFilters>
        </DrawerContent>
      </Drawer>
      <Popover>
        <PopoverTrigger render={<Button variant="outline" />}>Colour</PopoverTrigger>
        <PopoverContent>
          <ProductFilterGroup name="colour" label="Colour" look="swatches" collapsible={false}>
            <ProductFilterOption value="moss" color="#5f7355">
              Moss green
            </ProductFilterOption>
            <ProductFilterOption value="sand" color="#d9c7a7">
              Sand
            </ProductFilterOption>
          </ProductFilterGroup>
        </PopoverContent>
      </Popover>
      {chips}
      <output id="drawer-value">{JSON.stringify(value)}</output>
    </ProductFilters>
  );
}

const long = "Donaudampfschifffahrtsgesellschaft";
const arabic = "مؤسسة النسيج الشمالية";

function Narrow() {
  return (
    <ProductFilters
      defaultValue={{ brand: [long, arabic], size: [long], colour: [long], price: [0, 100000] }}
    >
      {chips}
      {(["list", "chips", "swatches"] as const).map((look, index) => (
        <ProductFilterGroup
          key={look}
          name={["brand", "size", "colour"][index] as string}
          label={`${long} ${look}`}
          look={look}
          searchable
        >
          {[long, arabic, "Oslo"].map((name) => (
            <ProductFilterOption key={name} value={name} count={1204300} color="#5f7355" indent={2}>
              {name}
            </ProductFilterOption>
          ))}
        </ProductFilterGroup>
      ))}
    </ProductFilters>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <div className="glowyx flex flex-col gap-10 p-4">
    <section id="side" className="glowyx w-64">
      <Side />
    </section>
    <section id="drawer">
      <InADrawer />
    </section>
    <section id="narrow" style={{ width: 220 }}>
      <Narrow />
    </section>
  </div>,
);
