"use client";

import { Button, Field, FieldLabel, SplitInput, splitEvenly } from "glowyx-ui";
import { useState } from "react";

const bill = 86.5;
const friends = [
  { value: "ada", label: "Ada" },
  { value: "noor", label: "Noor" },
  { value: "tomas", label: "Tomas" },
];

const evenly = () => {
  const parts = splitEvenly(bill, friends.length, 0.01);
  return Object.fromEntries(friends.map(({ value }, i) => [value, parts[i] ?? 0]));
};

export default function SplitInputMoney() {
  const [shares, setShares] = useState<Readonly<Record<string, number>>>(evenly);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <Field name="bill">
        <FieldLabel>Dinner on Friday</FieldLabel>
        <SplitInput
          items={friends}
          value={shares}
          onValueChange={setShares}
          total={bill}
          step={0.01}
          format={{ style: "currency", currency: "EUR" }}
          control="field"
        />
      </Field>
      <Button variant="outline" size="sm" className="self-start" onClick={() => setShares(evenly)}>
        Split evenly
      </Button>
    </div>
  );
}
