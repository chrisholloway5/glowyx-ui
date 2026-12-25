import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-golos-text",
  title: "Golos Text",
  description: "A closed, even sans commissioned for Russian state and social services.",
  category: "typography",
  keywords: ["cyrillic", "russian", "public service", "body text"],
  font: {
    family: "Golos Text",
    import: "Golos_Text",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/golos-text",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Golos+Text",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 40,
    suits: "public services and long texts in Cyrillic languages",
    goesWith: [
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
      {
        font: "font-lora",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2019 The Golos Text Project Authors (https://github.com/googlefonts/golos-text)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/golostext/OFL.txt",
  },
} as const satisfies Item;
