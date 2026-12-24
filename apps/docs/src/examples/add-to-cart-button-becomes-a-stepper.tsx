"use client";

import { AddToCartButton, MoneyProvider, Price } from "glowyx-ui";
import { useState } from "react";

const groceries = [
  { id: "bread", name: "Rye bread", price: "3.20", stock: 8 },
  { id: "butter", name: "Salted butter", price: "2.90", stock: 3 },
  { id: "eggs", name: "Six eggs", price: "2.60", stock: 12 },
];

export default function AddToCartButtonBecomesAStepper() {
  const [cart, setCart] = useState<Record<string, number>>({ butter: 1 });
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="w-full max-w-sm divide-y divide-border">
        {groceries.map(({ id, name, price, stock }) => (
          <li key={id} className="flex min-h-14 items-center gap-4 py-2">
            <span className="min-w-0 flex-1 font-medium text-sm">{name}</span>
            <Price size="sm" value={price} />
            <span className="flex w-28 justify-end">
              <AddToCartButton
                size="sm"
                variant="secondary"
                labels={{ add: "Add" }}
                itemName={name}
                max={stock}
                quantity={cart[id]}
                onQuantityChange={(quantity) => setCart({ ...cart, [id]: quantity })}
              />
            </span>
          </li>
        ))}
      </ul>
    </MoneyProvider>
  );
}
