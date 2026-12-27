"use client";

import { AddressForm, type AddressFormSuggestion } from "glowyx-ui";

const streets = ["Kadeweg", "Kanaalstraat", "Kerkplein", "Marktstraat", "Molenpad", "Havenweg"];

/** In your app it asks the address service, by way of your server. */
async function lookup(query: string): Promise<AddressFormSuggestion[]> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const number = /\d+/.exec(query)?.[0] ?? "12";
  const street = query.replace(/\d+/g, "").trim().toLowerCase();
  return streets
    .filter((name) => name.toLowerCase().startsWith(street.slice(0, 3)))
    .map((name) => ({
      id: name,
      label: `${name} ${number}, 1016 GV Amsterdam`,
      address: { line1: `${name} ${number}`, postalCode: "1016 GV", city: "Amsterdam" },
    }));
}

const cities: Record<string, string> = { "1012": "Amsterdam", "3011": "Rotterdam" };

export default function AddressFormLookup() {
  return (
    <AddressForm
      className="w-full max-w-lg"
      legend="Delivery address"
      countries={["NL", "BE", "DE"]}
      defaultValue={{ country: "NL" }}
      hideFields={["company"]}
      onLookup={lookup}
      onPostalCode={async (code) => ({ city: cities[code.slice(0, 4)] })}
    />
  );
}
