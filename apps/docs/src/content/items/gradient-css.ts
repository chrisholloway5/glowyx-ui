import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "gradient-css",
  title: "Gradient CSS",
  description: "Reads and writes linear, radial and conic gradients as CSS.",
  size: {
    limit: 2_700,
    why: "It mixes colours that sRGB doesn't have as browsers do, which takes the sums of OKLCH.",
  },
} as const satisfies Item;
