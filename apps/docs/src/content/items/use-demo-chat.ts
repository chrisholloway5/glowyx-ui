import type { Item } from "../item.ts";

// The AI templates take it from its own file. It answers from a script, so it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "use-demo-chat",
  title: "useDemoChat",
  description: "Answers in the AI templates without a server, and shows where yours goes in.",
} as const satisfies Item;
