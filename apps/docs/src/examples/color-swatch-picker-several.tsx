"use client";

import { ColorSwatchPicker, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";

const colors = [
  { value: "#ffffff", name: "White" },
  { value: "#111111", name: "Black" },
  { value: "#78716c", name: "Grey" },
  { value: "#92400e", name: "Brown" },
  { value: "#1d4ed8", name: "Blue" },
  { value: "#15803d", name: "Green" },
];
const shoes = [
  { name: "Harbour", color: "#1d4ed8" },
  { name: "Ridge", color: "#92400e" },
  { name: "Court", color: "#ffffff" },
  { name: "Night", color: "#111111" },
  { name: "Trail", color: "#15803d" },
  { name: "Pier", color: "#1d4ed8" },
];

export default function ColorSwatchPickerSeveral() {
  const [chosen, setChosen] = useState(["#1d4ed8", "#ffffff"]);
  const found = shoes.filter(({ color }) => chosen.length === 0 || chosen.includes(color));

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field name="colors">
        <FieldLabel>Shoes in these colours</FieldLabel>
        <ColorSwatchPicker multiple colors={colors} value={chosen} onValueChange={setChosen} />
      </Field>
      <p role="status" className="text-sm">
        {found.length === 0 ? "No shoes" : found.map(({ name }) => name).join(", ")}
      </p>
    </div>
  );
}
