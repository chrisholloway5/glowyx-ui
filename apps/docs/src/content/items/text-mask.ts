import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "text-mask",
  title: "Text Mask",
  description: "Fits typed text into a pattern and says where the caret belongs.",
  exports: [
    "applyMask",
    "unmask",
    "caretAfter",
    "isMaskComplete",
    "masks",
    "Mask",
    "MaskPattern",
    "MaskResult",
  ],
} as const satisfies Item;
