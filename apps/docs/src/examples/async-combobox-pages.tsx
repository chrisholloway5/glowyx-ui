"use client";

import { AsyncCombobox, type AsyncOptionsRequest, Field, FieldLabel } from "glowyx-ui";

const invoices = Array.from({ length: 96 }, (_, index) => ({
  number: String(2096 - index),
  amount: 40 + ((index * 137) % 900),
}));

// Stands in for your server, which gives 20 at a time and says where the next ones start.
async function findInvoices({ query, cursor }: AsyncOptionsRequest) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  const found = invoices.filter(({ number }) => number.includes(query));
  const start = Number(cursor ?? 0);
  const end = start + 20;
  return { items: found.slice(start, end), cursor: end < found.length ? String(end) : null };
}

export default function AsyncComboboxPages() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Invoice</FieldLabel>
      <AsyncCombobox
        load={findInvoices}
        itemToStringLabel={(invoice) => invoice.number}
        itemToStringValue={(invoice) => invoice.number}
        renderItem={({ number, amount }) => (
          <>
            <span className="flex-1">{number}</span>
            <span className="text-muted-foreground tabular-nums">€{amount}.00</span>
          </>
        )}
        placeholder="e.g. 2042"
      />
    </Field>
  );
}
