"use client";

import { Field, FieldLabel, RecordPicker } from "glowyx-ui";

const customers = [
  { id: "1", name: "Aster Bakery", town: "Hamburg", open: "3" },
  { id: "2", name: "Birchwood Clinic", town: "Leeds", open: "0" },
  { id: "3", name: "Cove Logistics", town: "Porto", open: "12" },
];

// Stands in for your server.
async function findCustomers({ query }: { query: string }) {
  const wanted = query.toLowerCase();
  return { items: customers.filter(({ name }) => name.toLowerCase().includes(wanted)) };
}

const customer = {
  load: findCustomers,
  getId: ({ id }: (typeof customers)[number]) => id,
  getTitle: ({ name }: (typeof customers)[number]) => name,
  kindLabel: { one: "customer", other: "customers" },
};

export default function RecordPickerSeveral() {
  return (
    <Field className="w-full max-w-md">
      <FieldLabel>Customers</FieldLabel>
      <RecordPicker<(typeof customers)[number], true>
        {...customer}
        multiple
        getHref={({ id }) => `#customer-${id}`}
        knownRecords={customers}
        defaultValue={["1", "3"]}
        name="customers"
      />
    </Field>
  );
}
