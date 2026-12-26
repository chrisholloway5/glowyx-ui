import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sandbox-page",
  title: "Sandbox Page",
  description: "Makes the document for a frame in which a page by a stranger runs, cut off.",
  exports: [
    "SandboxNews",
    "SandboxPageLine",
    "SandboxPageOptions",
    "SandboxRight",
    "sandboxNews",
    "sandboxPage",
    "sandboxPolicy",
    "sandboxTokens",
  ],
  size: { limit: 2_800, why: "It holds the scripts that run in the frame, as text." },
} as const satisfies Item;
