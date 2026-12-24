/** What the gallery filters themes by. A file of its own, for the browser needs no more than this. */

/** In the order of the colour wheel, with where each begins. Grey is what has hardly any colour. */
export const hues = {
  red: { title: "Red", from: 15, colour: "oklch(0.6 0.21 27)" },
  orange: { title: "Orange", from: 38, colour: "oklch(0.72 0.17 52)" },
  yellow: { title: "Yellow", from: 75, colour: "oklch(0.86 0.17 95)" },
  green: { title: "Green", from: 112, colour: "oklch(0.64 0.17 146)" },
  teal: { title: "Teal", from: 168, colour: "oklch(0.7 0.12 190)" },
  blue: { title: "Blue", from: 215, colour: "oklch(0.58 0.19 260)" },
  violet: { title: "Violet", from: 282, colour: "oklch(0.56 0.21 298)" },
  pink: { title: "Pink", from: 320, colour: "oklch(0.68 0.21 350)" },
  grey: { title: "Grey", from: 0, colour: "oklch(0.55 0 0)" },
} as const;
export type Hue = keyof typeof hues;

export const corners = { square: "Square", soft: "Soft", round: "Round" } as const;
export type Corner = keyof typeof corners;
