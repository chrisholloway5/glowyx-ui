import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "sample-pictures-additions",
  title: "Sample Pictures Additions",
  description:
    "Ten more scenes for Sample Pictures, and the arrangements that a seed chooses from.",
  size: {
    limit: 9000,
    why: "It is ten scenes, six dishes, six houses and five things. A server draws them, so a page only carries them when a client component does.",
  },
} as const satisfies Item;
