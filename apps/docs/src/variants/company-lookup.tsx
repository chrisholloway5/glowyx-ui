import { type Company, CompanyLookup } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/company-lookup.ts";

const company: Company = {
  id: "1",
  name: "Nordwind GmbH",
  number: "1234",
  numberLabel: "HRB",
  address: ["Hafenstraße 1", "Hamburg"],
  state: "active",
};
const load = async () => ({ items: [company] });

export default function CompanyLookupVariant({ size, state }: CombinationOf<typeof entry>) {
  const chosen = state === "closed" ? { ...company, state, since: "2024" } : company;
  return (
    <CompanyLookup
      size={size}
      load={load}
      aria-label="Company"
      defaultValue={state === "field" ? null : chosen}
    />
  );
}
