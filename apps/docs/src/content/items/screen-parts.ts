import type { Item } from "../item.ts";

// Without `exports`: the templates take the parts from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "screen-parts",
  title: "Screen Parts",
  description: "The frame every work screen stands in: width, heading, loading, empty and error.",
  size: {
    limit: 3800,
    why: "It is the frame, the header, the toolbar, the content with its states, the shapes of six kinds of screen and the offer of a draft, which no work screen uses apart.",
  },
} as const satisfies Item;
