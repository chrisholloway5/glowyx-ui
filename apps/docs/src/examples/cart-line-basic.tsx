"use client";

import {
  CartLine,
  CartLineActions,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  CartLineQuantity,
  CartLineRemove,
  type CartLineStatus,
  CartLineTitle,
  MoneyProvider,
  multiplyMoney,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: src="/shirt.jpg". */
const shirt = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#dfe5ee" d="M0 0h160v160H0z"/><path fill="#6f86a8" d="M60 34l-30 14-12 34 18 8 6-12v52h76V78l6 12 18-8-12-34-30-14c-6 10-34 10-40 0z"/><path fill="#5b7090" d="M60 34c6 10 34 10 40 0l-6-3c-6 6-22 6-28 0z"/></svg>')}`;

export default function CartLineBasic() {
  const [quantity, setQuantity] = useState(2);
  const [status, setStatus] = useState<CartLineStatus>("default");
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="w-full max-w-xl">
        <CartLine
          name="Linen shirt"
          quantity={quantity}
          status={status}
          onRestore={() => setStatus("default")}
        >
          <CartLineImage src={shirt} />
          <CartLineTitle render={<a href="#linen-shirt" />} />
          <CartLineOptions>
            <CartLineOption label="Colour" value="Washed blue" />
            <CartLineOption label="Size" value="M" />
          </CartLineOptions>
          <CartLineQuantity max={6} onValueChange={setQuantity} />
          <CartLinePrice value={multiplyMoney("49.00", quantity, "EUR")} each="49.00" />
          <CartLineActions>
            <CartLineRemove onRemove={() => setStatus("removed")} />
          </CartLineActions>
        </CartLine>
      </ul>
    </MoneyProvider>
  );
}
