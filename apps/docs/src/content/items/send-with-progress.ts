import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "send-with-progress",
  title: "Send With Progress",
  description: "Sends a body and tells how much of it has gone, which fetch can't.",
  exports: ["sendWithProgress", "SendWithProgressOptions"],
} as const satisfies Item;
