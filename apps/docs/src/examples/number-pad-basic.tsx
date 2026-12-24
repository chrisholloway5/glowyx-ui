"use client";

import { NumberPad, Price } from "glowyx-ui";
import { useState } from "react";

export default function NumberPadBasic() {
  const [amount, setAmount] = useState("");
  return (
    <div className="flex w-full max-w-72 flex-col items-center gap-6">
      <Price value={amount || 0} currency="EUR" size="lg" free={false} />
      <NumberPad currency="EUR" max={1000} value={amount} onValueChange={setAmount} />
    </div>
  );
}
