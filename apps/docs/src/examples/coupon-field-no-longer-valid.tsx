"use client";

import { CouponField, QuantityStepper } from "glowyx-ui";
import { useState } from "react";

export default function CouponFieldNoLongerValid() {
  const [mugs, setMugs] = useState(2);
  const [isUsed, setUsed] = useState(true);
  const total = mugs * 16;
  const code = {
    code: "MUGS30",
    label: "For orders over €30",
    saving: "5.00",
    error: total < 30 ? `Needs goods for €30, and there are €${total} in the cart.` : undefined,
  };
  return (
    <div className="flex w-full max-w-sm flex-col gap-5">
      <div className="flex items-center justify-between gap-4 text-sm">
        <span>Stoneware mug, €16</span>
        <QuantityStepper itemName="Stoneware mug" value={mugs} onValueChange={setMugs} max={9} />
      </div>
      <CouponField
        currency="EUR"
        locale="en-IE"
        codes={isUsed ? [code] : []}
        maxCodes={1}
        onApply={(typed) => {
          if (typed !== code.code) return { error: "" };
          setUsed(true);
        }}
        onRemove={() => setUsed(false)}
      />
    </div>
  );
}
