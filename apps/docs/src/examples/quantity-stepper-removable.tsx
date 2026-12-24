"use client";

import { MoneyProvider, multiplyMoney, Price, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

const start = [
  { id: "candles", name: "Beeswax candles", price: "14.00", quantity: 2, stock: 6 },
  { id: "holder", name: "Brass candle holder", price: "38.00", quantity: 1, stock: 3 },
];

export default function QuantityStepperRemovable() {
  const [lines, setLines] = useState(start);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul aria-label="Your cart" className="w-full max-w-md divide-y divide-border">
        {lines.map(({ id, name, price, quantity, stock }) => (
          <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <span className="grow font-medium text-sm">{name}</span>
            <QuantityStepper
              size="sm"
              itemName={name}
              max={stock}
              value={quantity}
              onValueChange={(next) =>
                setLines((all) =>
                  all.map((line) => (line.id === id ? { ...line, quantity: next } : line)),
                )
              }
              onRemove={() => setLines((all) => all.filter((line) => line.id !== id))}
            />
            <span className="w-16 text-end">
              <Price size="sm" value={multiplyMoney(price, quantity, "EUR")} />
            </span>
          </li>
        ))}
        {lines.length === 0 && (
          <li className="py-3 text-muted-foreground text-sm">Your cart is empty.</li>
        )}
      </ul>
    </MoneyProvider>
  );
}
