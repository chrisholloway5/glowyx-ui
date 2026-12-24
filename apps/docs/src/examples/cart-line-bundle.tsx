"use client";

import {
  Button,
  CartLine,
  CartLineActions,
  CartLineImage,
  CartLinePrice,
  CartLineQuantity,
  CartLineRemove,
  type CartLineStatus,
  CartLineTitle,
  MoneyProvider,
  multiplyMoney,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/bowl.jpg". */
const bowl = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#eee2dc" d="M0 0h160v160H0z"/><path fill="#b86f52" d="M30 74h100c0 32-22 48-50 48S30 106 30 74z"/><path fill="#9c5a40" d="M30 74h100v8H30z"/><path fill="#9c5a40" d="M62 120h36v8H62z"/></svg>')}`;
const plate = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#e6e4ee" d="M0 0h160v160H0z"/><circle cx="80" cy="80" r="50" fill="#8f89ad"/><circle cx="80" cy="80" r="34" fill="#a7a1c2"/></svg>')}`;

export default function CartLineBundle() {
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<CartLineStatus>("default");
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="w-full max-w-xl">
        <CartLine
          name="Breakfast set for two"
          quantity={quantity}
          status={status}
          onRestore={() => setStatus("default")}
        >
          <CartLineTitle />
          <CartLineQuantity onValueChange={setQuantity} />
          <CartLinePrice
            value={multiplyMoney("68.00", quantity, "EUR")}
            was={multiplyMoney("84.00", quantity, "EUR")}
          />
          <CartLineActions>
            <CartLineRemove onRemove={() => setStatus("removed")} />
            <Button variant="ghost" size="sm" className="px-2.5 text-muted-foreground">
              Change the set
            </Button>
          </CartLineActions>
          <ul aria-label="In the set" className="mt-2 border-border border-s ps-4">
            <CartLine density="compact" readOnly name="Terracotta bowl" quantity={2 * quantity}>
              <CartLineImage src={bowl} />
              <CartLineTitle />
              <CartLineQuantity />
            </CartLine>
            <CartLine density="compact" readOnly name="Side plate" quantity={2 * quantity}>
              <CartLineImage src={plate} />
              <CartLineTitle />
              <CartLineQuantity />
            </CartLine>
          </ul>
        </CartLine>
      </ul>
    </MoneyProvider>
  );
}
