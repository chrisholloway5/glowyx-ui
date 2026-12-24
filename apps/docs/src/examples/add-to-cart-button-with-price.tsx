"use client";

import { AddToCartButton, MoneyProvider, multiplyMoney, Price, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

const price = "8.50";

export default function AddToCartButtonWithPrice() {
  const [quantity, setQuantity] = useState(2);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <div className="flex w-full max-w-sm flex-wrap gap-3">
        <QuantityStepper
          size="lg"
          itemName="Coffee beans, 250 g"
          value={quantity}
          onValueChange={setQuantity}
        />
        <div className="min-w-56 flex-1">
          <AddToCartButton
            fullWidth
            size="lg"
            itemName="Coffee beans, 250 g"
            price={<Price value={multiplyMoney(price, quantity, "EUR")} />}
            onAdd={() => new Promise((resolve) => setTimeout(resolve, 800))}
          />
        </div>
      </div>
    </MoneyProvider>
  );
}
