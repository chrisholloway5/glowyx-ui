import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tone-styles",
  title: "Tone Styles",
  description: "The soft, outline, solid and plain surfaces of each tone, written once.",
  exports: ["Tone", "ToneVariant", "toneChip", "toneRing", "toneSurfaces"],
} as const satisfies Item;
