import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-unbounded",
  title: "Unbounded",
  description: "Very wide, rounded letters for short titles in Latin and Cyrillic.",
  category: "typography",
  keywords: ["wide", "futuristic", "crypto", "cyrillic", "event"],
  font: {
    family: "Unbounded",
    import: "Unbounded",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/unbounded",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Unbounded",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 50,
    suits: "technology brands, events and short titles",
    goesWith: [
      {
        font: "font-onest",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Unbounded Project Authors (https://github.com/googlefonts/unbounded)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/unbounded/OFL.txt",
  },
} as const satisfies Item;
