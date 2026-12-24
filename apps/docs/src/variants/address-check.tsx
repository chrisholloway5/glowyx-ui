"use client";

import { AddressCheck } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type addressCheck from "../content/items/address-check.ts";

type Combination = CombinationOf<typeof addressCheck>;

const typed = {
  line1: "Prinsengracht 263",
  postalCode: "1001 GV",
  city: "Amsterdam",
  country: "NL",
};

export default function AddressCheckVariant({ layout, size, verdict }: Combination) {
  return (
    <AddressCheck
      className={verdict === "changed" ? "w-lg max-w-full" : "w-80 max-w-full"}
      layout={layout}
      size={size}
      entered={typed}
      suggested={verdict === "changed" ? { ...typed, postalCode: "1016 GV" } : undefined}
      missing={verdict === "incomplete" ? ["line2"] : undefined}
      from="NL"
      onEdit={() => {}}
    />
  );
}
