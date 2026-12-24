"use client";

import { NumberPad, NumberPadKey, Price } from "glowyx-ui";
import { useState } from "react";

export default function NumberPadTill() {
  const [price, setPrice] = useState("");
  return (
    <div className="flex w-full max-w-72 flex-col gap-4">
      <div className="flex items-baseline justify-between rounded-lg bg-muted px-4 py-3">
        <span className="text-muted-foreground text-sm">Price</span>
        <Price value={price || 0} currency="EUR" size="lg" free={false} />
      </div>
      <NumberPad
        entry="cents"
        order="till"
        variant="outline"
        currency="EUR"
        maxLength={7}
        extraKey={<NumberPadKey value="00" />}
        value={price}
        onValueChange={setPrice}
      />
    </div>
  );
}
