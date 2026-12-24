import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "safe-return-path",
  title: "Safe Return Path",
  description: "Reads where to go after signing in, and refuses addresses of other sites.",
  exports: ["SafeReturnPathOptions", "safeReturnPath", "withReturnPath"],
} as const satisfies Item;
