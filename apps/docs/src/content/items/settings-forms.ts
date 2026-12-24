import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "settings-forms",
  title: "Settings Forms",
  description:
    "What the forms of a settings page tell each other, and their values as a form sends them.",
} as const satisfies Item;
