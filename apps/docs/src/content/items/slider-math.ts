import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "slider-math",
  title: "Slider Math",
  description: "Where a value stands on a slider, and which value a pointer or a key means.",
  exports: ["SliderScale"],
} as const satisfies Item;
