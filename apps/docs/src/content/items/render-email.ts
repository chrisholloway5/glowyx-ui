import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "render-email",
  title: "Render Email",
  description: "Writes a mail out of React elements: HTML for mail programs, and the same as text.",
  exports: ["RenderedEmail", "renderEmail"],
} as const satisfies Item;
