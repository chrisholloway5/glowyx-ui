import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-tilt-warp",
  title: "Tilt Warp",
  description: "Fat shop-window letters with rounded ends, after a sign painter's geometry.",
  category: "typography",
  keywords: ["shop window", "sign painter", "vinyl", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Tilt Warp",
    import: "Tilt_Warp",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/tilt-warp",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Tilt+Warp",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 12,
    suits: "shop fronts, delis and sale signs",
    goesWith: [
      {
        font: "font-tilt-neon",
        for: "second lines",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2019 The Tilt Project Authors (https://github.com/googlefonts/Tilt-Fonts)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/tiltwarp/OFL.txt",
  },
} as const satisfies Item;
