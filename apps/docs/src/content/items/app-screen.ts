import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "app-screen",
  title: "App Screen",
  description: "The frame of an app template: its height, bars, panes and the level of its titles.",
  size: {
    limit: 2800,
    why: "It is the frame, its bars, the body, the panes and the links to them, which no app screen uses apart.",
  },
} as const satisfies Item;
