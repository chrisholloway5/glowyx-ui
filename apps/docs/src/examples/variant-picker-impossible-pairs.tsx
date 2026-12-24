"use client";

import { VariantPicker } from "glowyx-ui";
import { useState } from "react";

const waists = ["28", "30", "32", "34"];
const lengths = ["30", "32", "34"];

const options = [
  { name: "Waist", values: waists.map((value) => ({ value })) },
  { name: "Length", values: lengths.map((value) => ({ value })) },
];

// The narrow ones aren't made in the longest length.
const variants = waists.flatMap((waist) =>
  lengths
    .filter((length) => !(length === "34" && Number(waist) < 32))
    .map((length) => ({
      id: `jeans-${waist}-${length}`,
      options: { Waist: waist, Length: length },
    })),
);

export default function VariantPickerImpossiblePairs() {
  const [article, setArticle] = useState<string | undefined>("jeans-32-34");
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <VariantPicker
        aria-label="Jeans"
        options={options}
        variants={variants}
        defaultValue={{ Waist: "32", Length: "34" }}
        onValueChange={(_, { variant }) => setArticle(variant?.id)}
      />
      <p className="text-muted-foreground text-sm">
        Press waist 28 and then 34. Article: {article ?? "none yet"}
      </p>
    </div>
  );
}
