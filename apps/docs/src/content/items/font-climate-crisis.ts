import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-climate-crisis",
  title: "Climate Crisis",
  description: "A Finnish newspaper's heavy letters, made to melt with the Arctic ice.",
  category: "typography",
  keywords: ["climate change", "melting", "newspaper", "poster", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Climate Crisis",
    import: "Climate_Crisis",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/climate-crisis",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Climate+Crisis",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 16,
    suits: "climate reports, protest and posters",
    goesWith: [
      {
        font: "font-libre-franklin",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The Climate Crisis Project Authors (https://github.com/dancoull/ClimateCrisis)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/climatecrisis/OFL.txt",
  },
} as const satisfies Item;
