import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tilt-neon",
  title: "Tilt Neon",
  description: "Letters bent like the glass tubes of a neon sign, in one line weight.",
  category: "typography",
  keywords: ["neon sign", "tube", "bar", "night", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Tilt Neon",
    import: "Tilt_Neon",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/tilt-neon",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tilt+Neon",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 19,
    suits: "bars, arcades and opening hours",
    goesWith: [
      {
        font: "font-tilt-warp",
        for: "headlines",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2019 The Tilt Project Authors (https://github.com/googlefonts/Tilt-Fonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tiltneon/OFL.txt",
  },
} as const satisfies Item;
