"use client";

import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  ProductFilterApplied,
  ProductFilterApply,
  ProductFilterClear,
  ProductFilterGroup,
  ProductFilterOption,
  ProductFilters,
  type ProductFiltersValue,
} from "glowyx-ui";
import { useState } from "react";

const kettles = [
  { material: "steel", power: "2200" },
  { material: "steel", power: "3000" },
  { material: "steel", power: "3000" },
  { material: "glass", power: "2200" },
  { material: "glass", power: "3000" },
  { material: "ceramic", power: "1500" },
];

const isFit = (kettle: (typeof kettles)[number], filters: ProductFiltersValue) =>
  (["material", "power"] as const).every((group) => {
    const chosen = filters[group] ?? [];
    return chosen.length === 0 || chosen.some((one) => one === kettle[group]);
  });

export default function ProductFiltersInADrawer() {
  const [filters, setFilters] = useState<ProductFiltersValue>({ material: ["steel"] });
  const [draft, setDraft] = useState(filters);
  const countOf = (chosen: ProductFiltersValue) =>
    kettles.filter((kettle) => isFit(kettle, chosen)).length;
  const count = (group: string, option: string) => countOf({ ...draft, [group]: [option] });

  return (
    // Around it all, so that the chips on the page know the groups in the drawer.
    <ProductFilters
      value={filters}
      onValueChange={setFilters}
      className="flex w-full flex-col items-start gap-4"
    >
      <Drawer onOpenChange={() => setDraft(filters)}>
        <DrawerTrigger render={<Button variant="outline" />}>Filter kettles</DrawerTrigger>
        <DrawerContent size="sm" scroll="body">
          <ProductFilters
            mode="apply"
            value={filters}
            onValueChange={setFilters}
            onDraftChange={setDraft}
            results={countOf(draft)}
            className="flex min-h-0 flex-1 flex-col"
          >
            <DrawerHeader>
              <DrawerTitle>Filter kettles</DrawerTitle>
              <DrawerDescription>Nothing changes until you show them.</DrawerDescription>
            </DrawerHeader>
            <DrawerBody>
              <ProductFilterGroup name="material" label="Material">
                <ProductFilterOption value="steel" count={count("material", "steel")}>
                  Steel
                </ProductFilterOption>
                <ProductFilterOption value="glass" count={count("material", "glass")}>
                  Glass
                </ProductFilterOption>
                <ProductFilterOption value="ceramic" count={count("material", "ceramic")}>
                  Ceramic
                </ProductFilterOption>
              </ProductFilterGroup>
              <ProductFilterGroup name="power" label="Power" look="chips">
                <ProductFilterOption value="1500">1,500 W</ProductFilterOption>
                <ProductFilterOption value="2200">2,200 W</ProductFilterOption>
                <ProductFilterOption value="3000">3,000 W</ProductFilterOption>
              </ProductFilterGroup>
            </DrawerBody>
            <DrawerFooter>
              <ProductFilterClear variant="outline" size="md" />
              <DrawerClose render={<ProductFilterApply />} />
            </DrawerFooter>
          </ProductFilters>
        </DrawerContent>
      </Drawer>
      <ProductFilterApplied>
        <ProductFilterClear />
      </ProductFilterApplied>
      <p className="text-muted-foreground text-sm">{countOf(filters)} of 6 kettles</p>
    </ProductFilters>
  );
}
