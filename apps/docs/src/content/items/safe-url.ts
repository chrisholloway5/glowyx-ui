import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "safe-url",
  title: "Safe URL",
  description:
    "Says whether an address a model or a stranger wrote may become a link or a picture.",
  exports: ["safeUrl", "sourceHost", "SafeUrl", "SafeUrlOptions"],
} as const satisfies Item;
