import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "code-frame",
  title: "Code Frame",
  description:
    "The part of a code block that needs script: scrolling, wrapping and folding its lines.",
  exports: ["CodeFrame", "CodeFrameOwnProps", "CodeFrameProps"],
} as const satisfies Item;
