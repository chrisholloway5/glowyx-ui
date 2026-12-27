"use client";

import { AddressForm, type AddressFormSuggestion } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type addressForm from "../content/items/address-form.ts";

type Combination = CombinationOf<typeof addressForm>;

const filled = {
  name: "Ana Reyes",
  line1: "Hauptstr. 5",
  line2: "2nd floor",
  postalCode: "10115",
  city: "Berlin",
  country: "DE",
};

const search = async (): Promise<AddressFormSuggestion[]> => [
  { id: "1", label: "Hauptstr. 5, 10115 Berlin", address: filled },
];

export default function AddressFormVariant({ size, state }: Combination) {
  const isFilled = state === "filled" || state === "with errors" || state === "disabled";
  return (
    <AddressForm
      className="w-md max-w-full"
      legend="Delivery address"
      size={size}
      defaultValue={isFilled ? filled : { country: state === "one country" ? "DE" : "US" }}
      countries={state === "one country" ? ["DE"] : undefined}
      hideFields={["company"]}
      onLookup={state === "with lookup" ? search : undefined}
      errors={
        state === "with errors"
          ? { line1: "This street isn't in Berlin.", postalCode: "Not in Berlin." }
          : undefined
      }
      disabled={state === "disabled"}
    />
  );
}
