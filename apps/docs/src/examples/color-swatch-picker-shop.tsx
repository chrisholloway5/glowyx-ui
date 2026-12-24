"use client";

import { Button, ColorSwatchPicker, Field, FieldLabel } from "glowyx-ui";
import { useState } from "react";

const colors = [
  { value: "#f5f0e6", name: "Linen" },
  { value: "#c2410c", name: "Rust" },
  { value: "#3f6212", name: "Moss", unavailable: true },
  { value: "#1e293b", name: "Midnight" },
];

export default function ColorSwatchPickerShop() {
  const [color, setColor] = useState("#f5f0e6");
  const soldOut = colors.find(({ value }) => value === color)?.unavailable;

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field name="fabric">
        <FieldLabel>Fabric of the chair</FieldLabel>
        <ColorSwatchPicker
          colors={colors}
          size="lg"
          showName
          unavailableLabel="sold out"
          value={color}
          onValueChange={setColor}
        />
      </Field>
      <Button className="self-start" variant={soldOut ? "outline" : "default"}>
        {soldOut ? "Tell me when it is back" : "Add to basket"}
      </Button>
    </div>
  );
}
