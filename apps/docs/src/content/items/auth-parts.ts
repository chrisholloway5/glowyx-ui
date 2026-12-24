import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "auth-parts",
  title: "Auth Parts",
  description:
    "The frame, head, provider buttons and notices every sign-in and sign-up screen uses.",
} as const satisfies Item;
