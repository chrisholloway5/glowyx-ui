import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-sofia-sans",
  title: "Sofia Sans",
  description: "The city of Sofia's sans, with squared curves and three alphabets.",
  category: "typography",
  keywords: ["bulgarian", "cyrillic", "din alternative", "city"],
  font: {
    family: "Sofia Sans",
    import: "Sofia_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/sofia-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Sofia+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek"],
    axes: [
      {
        tag: "wght",
        min: 1,
        max: 1000,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 40,
    suits: "city services, transport and Cyrillic sites",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2019 The Sofia Sans Project Authors (https://github.com/lettersoup/Sofia-Sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sofiasans/OFL.txt",
  },
} as const satisfies Item;
