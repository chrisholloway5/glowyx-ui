"use client";

import { CorrelationMatrix } from "glowyx-ui";
import { useState } from "react";

const names = ["Search", "Social", "Email", "Radio", "Shops", "Partners"];

const matrix = [
  [1, 0.72, 0.31, -0.12, 0.44, 0.05],
  [0.72, 1, 0.38, -0.26, 0.29, 0.11],
  [0.31, 0.38, 1, 0.02, 0.57, -0.33],
  [-0.12, -0.26, 0.02, 1, 0.68, null],
  [0.44, 0.29, 0.57, 0.68, 1, -0.17],
  [0.05, 0.11, -0.33, null, -0.17, 1],
];

export default function CorrelationMatrixCircles() {
  const [pair, setPair] = useState<string | null>("Search:Social");
  return (
    <CorrelationMatrix
      names={names}
      matrix={matrix}
      part="full"
      mark="circle"
      value={pair}
      onValueChange={setPair}
      label="Channels that bring sales in the same weeks"
      locale="en-US"
      className="w-full max-w-lg"
    />
  );
}
