"use client";

import { RecoveryPhraseField } from "glowyx-ui";

// A few words for the example. A real list has 2,048.
const words = [
  "apple",
  "arm",
  "army",
  "bread",
  "cabin",
  "candle",
  "desk",
  "echo",
  "frost",
  "garden",
  "harbor",
  "ivory",
  "jacket",
];

export default function RecoveryPhraseFieldChecked() {
  return (
    <RecoveryPhraseField
      length={12}
      words={words}
      check={async (phrase) => phrase[0] === "apple" || "This phrase is for another account"}
      className="w-full"
    />
  );
}
