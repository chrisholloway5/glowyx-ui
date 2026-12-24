import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-section-pointer",
  title: "useSectionPointer",
  description: "Tells a background where the pointer is in the section it lies behind.",
  exports: ["useSectionPointer", "SectionPointerHandlers"],
} as const satisfies Item;
