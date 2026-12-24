"use client";

import {
  CartLine,
  CartLineImage,
  CartLinePrice,
  CartLineQuantity,
  CartLineTitle,
  FreeShippingMeter,
  MoneyProvider,
  multiplyMoney,
  sumMoney,
} from "glowyx-ui";
import { useState } from "react";

const goods = [
  { name: "Stoneware bowl", price: "18.50" },
  { name: "Olive wood spoon", price: "9.80" },
];

export default function FreeShippingMeterInACart() {
  const [quantities, setQuantities] = useState([1, 1]);
  const lines = goods.map(({ name, price }, index) => {
    const quantity = quantities[index] ?? 0;
    return { name, quantity, each: price, total: multiplyMoney(price, quantity, "EUR") };
  });
  const subtotal = sumMoney(
    lines.map(({ total }) => total),
    "EUR",
  );
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-md flex-col rounded-xl border border-border bg-card text-card-foreground">
        <div className="border-border border-b p-4">
          <h3 className="mb-2 font-semibold">Your cart</h3>
          <FreeShippingMeter size="sm" value={subtotal} goal={45} />
        </div>
        <ul className="px-4">
          {lines.map(({ name, quantity, each, total }, index) => (
            <CartLine key={name} name={name} quantity={quantity} density="compact">
              <CartLineImage />
              <CartLineTitle />
              <CartLineQuantity
                min={1}
                onValueChange={(next) =>
                  setQuantities(quantities.map((each, at) => (at === index ? next : each)))
                }
              />
              <CartLinePrice value={total} each={each} />
            </CartLine>
          ))}
        </ul>
      </div>
    </MoneyProvider>
  );
}
