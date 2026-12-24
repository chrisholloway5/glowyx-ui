import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-plus-jakarta-sans",
  title: "Plus Jakarta Sans",
  description: "A round, modern sans with lively shapes, for consumer apps and landing pages.",
  category: "typography",
  keywords: ["startup", "landing page", "consumer app", "geometric sans"],
  font: {
    family: "Plus Jakarta Sans",
    import: "Plus_Jakarta_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/plus-jakarta-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Plus+Jakarta+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 27,
    suits: "landing pages and apps for consumers",
    goesWith: [
      {
        font: "font-lora",
        for: "texts",
      },
      {
        font: "font-ibm-plex-mono",
        for: "figures",
      },
    ],
    copyright:
      "Copyright 2020 The Plus Jakarta Sans Project Authors (https://github.com/tokotype/PlusJakartaSans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt",
  },
} as const satisfies Item;
