"use client";

import { AsyncCombobox, Field, FieldDescription, FieldLabel } from "glowyx-ui";

const names =
  "Ada Ben Carla Dev Elin Femi Grace Hugo Ines Jonas Kim Lena Milo Nora Omar Pia Rosa Sami Tove Uma";
const surnames = "Berg Costa Dahl Evans Fischer Gallo Haddad Iversen Jansen Kaya";

// 2,000 made-up customers: 20 names, 10 initials and 10 surnames.
const customers = names.split(" ").flatMap((name) =>
  [..."ABCDEFGHIJ"].flatMap((initial) =>
    surnames.split(" ").map((surname) => ({
      id: `${name}-${initial}-${surname}`.toLowerCase(),
      name: `${name} ${initial}. ${surname}`,
    })),
  ),
);

// Stands in for your server. In an app this is a fetch, which takes the signal.
async function findCustomers({ query }: { query: string }) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  const words = query.toLowerCase().split(" ");
  const found = customers.filter(({ name }) =>
    words.every((word) => name.toLowerCase().includes(word)),
  );
  return { items: found.slice(0, 20) };
}

export default function AsyncComboboxBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Customer</FieldLabel>
      <AsyncCombobox
        load={findCustomers}
        itemToStringLabel={(customer) => customer.name}
        itemToStringValue={(customer) => customer.id}
        placeholder="e.g. Ada Berg"
        showClear
      />
      <FieldDescription>One of 2,000. The list shows the first 20 that fit.</FieldDescription>
    </Field>
  );
}
