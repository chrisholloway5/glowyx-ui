"use client";

import {
  CartLine,
  CartLineActions,
  CartLineImage,
  CartLineNote,
  CartLinePrice,
  CartLineQuantity,
  CartLineRemove,
  CartLineTitle,
  MoneyProvider,
  multiplyMoney,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours are files: src="/mug.jpg". */
const mug = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#e4ebe4" d="M0 0h160v160H0z"/><path fill="none" stroke="#5f7d6a" stroke-width="10" d="M104 68h10a14 14 0 0 1 14 14v6a14 14 0 0 1-14 14h-10"/><path fill="#6f9079" d="M42 52h64v54a16 16 0 0 1-16 16H58a16 16 0 0 1-16-16z"/><path fill="#5f7d6a" d="M42 52h64v10H42z"/></svg>')}`;
const bowl = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><path fill="#eee2dc" d="M0 0h160v160H0z"/><path fill="#b86f52" d="M30 74h100c0 32-22 48-50 48S30 106 30 74z"/><path fill="#9c5a40" d="M30 74h100v8H30z"/><path fill="#9c5a40" d="M62 120h36v8H62z"/></svg>')}`;

export default function CartLineNotes() {
  const [mugs, setMugs] = useState(2);
  const [hasBowl, setHasBowl] = useState(true);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul className="w-full max-w-xl">
        <CartLine name="Stoneware mug" quantity={mugs}>
          <CartLineImage src={mug} />
          <CartLineTitle />
          <CartLineNote>The price was €20.00 when you added it.</CartLineNote>
          <CartLineNote tone="warning">Only 2 left.</CartLineNote>
          <CartLineQuantity max={2} onValueChange={setMugs} />
          <CartLinePrice value={multiplyMoney("16.00", mugs, "EUR")} each="16.00" />
        </CartLine>
        <CartLine
          name="Terracotta bowl"
          quantity={1}
          status={hasBowl ? "unavailable" : "removed"}
          onRestore={() => setHasBowl(true)}
        >
          <CartLineImage src={bowl} />
          <CartLineTitle />
          <CartLineNote tone="error">Sold out since you added it.</CartLineNote>
          <CartLineQuantity />
          <CartLinePrice value="24.00" />
          <CartLineActions>
            <CartLineRemove onRemove={() => setHasBowl(false)} />
          </CartLineActions>
        </CartLine>
      </ul>
    </MoneyProvider>
  );
}
