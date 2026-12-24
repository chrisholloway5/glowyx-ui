"use client";

import { Button, VariantMatrix, type VariantMatrixValue } from "glowyx-ui";
import { useState } from "react";

const lengths = ["30", "32", "34"];
const waists = ["28", "30", "32"];
const cuts = ["Straight", "Tapered"];
const options = [
  { name: "Length", values: lengths.map((value) => ({ value })) },
  { name: "Waist", values: waists.map((value) => ({ value })) },
  { name: "Cut", values: cuts.map((value) => ({ value })) },
];
const variants = cuts.flatMap((cut) =>
  waists.flatMap((waist) =>
    lengths.map((length) => ({
      id: `${cut}-${waist}-${length}`,
      options: { Cut: cut, Waist: waist, Length: length },
      stock: 200,
    })),
  ),
);

/** A first line or a first column of names isn't part of the order. */
function withoutHeads(cells: readonly (readonly string[])[]) {
  return cells
    .filter((row) => row.some((cell) => /^\s*\d+\s*$/.test(cell)))
    .map((row) => (/[a-z]/i.test(row[0] ?? "") ? row.slice(1) : row));
}

export default function VariantMatrixPaste() {
  const [value, setValue] = useState<VariantMatrixValue>({});
  return (
    <div className="flex w-full max-w-2xl flex-col items-start gap-4">
      <p className="m-0 text-muted-foreground text-sm">
        Copy a block of cells from your spreadsheet, and paste it into the cell where it begins.
      </p>
      <VariantMatrix
        aria-label="Jeans"
        options={options}
        variants={variants}
        value={value}
        onValueChange={setValue}
        onPasteCells={withoutHeads}
        maxHeight={420}
      />
      <Button variant="outline" onClick={() => setValue({})}>
        Clear all
      </Button>
    </div>
  );
}
