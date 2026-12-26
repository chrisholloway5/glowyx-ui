"use client";

import { MoneyProvider, useMoney } from "glowyx-ui";

const items = [
  { name: "Oak stool", price: "89.00" },
  { name: "Linen cushion", price: "24.50" },
  { name: "Reading lamp", price: "1149.00" },
];

function PriceList() {
  const { format, tax } = useMoney();
  return (
    <div className="w-full max-w-sm text-sm">
      <dl className="divide-y divide-border">
        {items.map(({ name, price }) => (
          <div key={name} className="flex justify-between gap-4 py-2.5">
            <dt>{name}</dt>
            <dd className="font-medium tabular-nums" suppressHydrationWarning>
              {format(price)}
            </dd>
          </div>
        ))}
      </dl>
      {tax === "included" ? (
        <p className="border-border border-t pt-2.5 text-muted-foreground">Prices include VAT.</p>
      ) : null}
    </div>
  );
}

export default function UseMoneyOneCurrency() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE" tax="included">
      <PriceList />
    </MoneyProvider>
  );
}
