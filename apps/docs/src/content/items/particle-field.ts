import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "particle-field",
  title: "Particle field",
  description: "Works out and draws the dust and the light of Particles.",
  size: {
    limit: 3200,
    why: "It is all of a small animation: where each speck is and how warm, the light's way, the drawing, and when to look for another size, theme or pointer. Particles alone needs it.",
  },
} as const satisfies Item;
