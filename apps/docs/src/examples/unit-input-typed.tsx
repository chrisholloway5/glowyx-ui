"use client";

import { Field, FieldDescription, FieldLabel, UnitInput, unitSets } from "glowyx-ui";
import { useState } from "react";

const lengths = unitSets.length.filter(({ value }) => ["m", "cm", "in", "ft"].includes(value));

export default function BodyHeight() {
  const [height, setHeight] = useState<{ amount: number | null; unit: string }>({
    amount: null,
    unit: "m",
  });
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Height</FieldLabel>
      <UnitInput units={lengths} value={height} onValueChange={setHeight} placeholder="180cm" />
      <FieldDescription>
        {height.amount === null
          ? "Write the unit too, such as 180cm or 5.9 ft."
          : `Stored as ${height.amount} and "${height.unit}".`}
      </FieldDescription>
    </Field>
  );
}
