"use client";

import { SizeGuide } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type sizeGuide from "../content/items/size-guide.ts";

const measures = [
  { id: "chest", label: "Chest" },
  { id: "waist", label: "Waist" },
];

const sizes = [
  { id: "s", labels: { EU: "36", UK: "8" }, measures: { chest: [82, 85], waist: [64, 67] } },
  { id: "m", labels: { EU: "38", UK: "10" }, measures: { chest: [86, 89], waist: [68, 71] } },
  { id: "l", labels: { EU: "40", UK: "12" }, measures: { chest: [90, 95], waist: [72, 77] } },
] as const;

export default function SizeGuideVariant({
  units,
  density,
  state,
}: CombinationOf<typeof sizeGuide>) {
  return (
    <SizeGuide
      sizes={sizes}
      measures={measures}
      defaultUnits={units}
      density={density}
      defaultValue={state === "plain" || state === "sold out" ? null : "m"}
      available={state === "sold out" ? ["s", "l"] : undefined}
      onValueChange={state === "to choose from" ? () => {} : undefined}
      className="w-88 max-w-full"
    />
  );
}
