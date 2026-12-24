import type { Item } from "../item.ts";

// Without `exports`: the templates take the scenes from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "sample-scenes",
  title: "Sample Scenes",
  description:
    "Small product pictures drawn in code, so sections look finished before you have shots.",
  size: {
    limit: 11_500,
    why: "It holds eleven pictures. An app brings those it uses, at about 3 kB for the first and 1 kB for each more.",
  },
} as const satisfies Item;
