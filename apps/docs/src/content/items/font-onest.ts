import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-onest",
  title: "Onest",
  description: "A sans that treats Latin and Cyrillic as equals, for interfaces and texts.",
  category: "typography",
  keywords: ["cyrillic", "russian", "ukrainian", "interface"],
  font: {
    family: "Onest",
    import: "Onest",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/onest",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Onest",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 33,
    suits: "interfaces and texts in Cyrillic languages",
    goesWith: [
      {
        font: "font-lora",
        for: "reading",
      },
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2021 The Onest Project Authors (https://github.com/googlefonts/onest)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/onest/OFL.txt",
  },
} as const satisfies Item;
