"use client";

import { AsyncCombobox, Button, Field, FieldDescription, FieldLabel } from "glowyx-ui";
import { useState } from "react";

const suppliers = [
  { id: "s-104", name: "Alder Timber" },
  { id: "s-117", name: "Brook Paper Mill" },
  { id: "s-131", name: "Fjord Glass" },
  { id: "s-152", name: "Quarry Stoneworks" },
];

const soon = () => new Promise((resolve) => setTimeout(resolve, 1200));

export default function AsyncComboboxPreselected() {
  const [round, setRound] = useState(0);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Field className="w-full">
        <FieldLabel>Supplier</FieldLabel>
        <AsyncCombobox
          key={round}
          defaultValue="s-131"
          // Both stand in for your server.
          loadItem={async (id) => {
            await soon();
            return suppliers.find((supplier) => supplier.id === id);
          }}
          load={async ({ query }) => {
            await soon();
            return {
              items: suppliers.filter(({ name }) =>
                name.toLowerCase().includes(query.toLowerCase()),
              ),
            };
          }}
          itemToStringLabel={(supplier) => supplier.name}
          itemToStringValue={(supplier) => supplier.id}
          placeholder="Find a supplier"
        />
        <FieldDescription>
          The order only says s-131. The name comes a moment later.
        </FieldDescription>
      </Field>
      <Button variant="outline" size="sm" onClick={() => setRound(round + 1)}>
        Open the order again
      </Button>
    </div>
  );
}
