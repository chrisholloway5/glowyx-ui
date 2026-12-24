import type { Item } from "../item.ts";

// Without `exports`: the templates take the goods from their own file, and they stay out of glowyx-ui.
export default {
  kind: "lib",
  id: "sample-goods",
  title: "Sample Goods",
  description:
    "Original drawn products in several views and colours, in place of product photographs.",
  size: {
    limit: 10_500,
    why: "It is sixteen drawings and the rooms they stand in, and a good is chosen by its name. A server draws them, so a page only carries them when a client component does, and samples leave an app with its first photographs.",
  },
} as const satisfies Item;
