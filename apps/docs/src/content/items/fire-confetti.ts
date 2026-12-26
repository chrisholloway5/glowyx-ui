import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "fire-confetti",
  title: "Fire Confetti",
  description:
    "Throws the confetti, on one canvas that all shots share and that goes with the last piece.",
  exports: ["ConfettiOptions", "ConfettiPreset", "ConfettiShape", "fireConfetti"],
} as const satisfies Item;
