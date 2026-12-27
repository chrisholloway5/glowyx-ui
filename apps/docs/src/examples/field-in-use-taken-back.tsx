"use client";

import { Field, FieldInUse, FieldLabel, Input } from "glowyx-ui";
import { useState } from "react";

export default function FieldInUseTakenBack() {
  const [price, setPrice] = useState("40");
  const [by, setBy] = useState<{ id: string; name: string } | null>(null);
  return (
    <FieldInUse
      className="w-full max-w-sm"
      by={by}
      // The server answers after a moment: Ben was first.
      onClaim={() =>
        new Promise<boolean>((answer) => {
          setTimeout(() => {
            setBy({ id: "ben", name: "Ben Okafor" });
            setPrice("45");
            answer(false);
            setTimeout(() => setBy(null), 4000);
          }, 1500);
        })
      }
    >
      <Field>
        <FieldLabel>Price</FieldLabel>
        <Input value={price} onChange={(event) => setPrice(event.target.value)} />
      </Field>
    </FieldInUse>
  );
}
