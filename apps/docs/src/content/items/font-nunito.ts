import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-nunito",
  title: "Nunito",
  description: "A soft sans with rounded ends, for learning, health and families.",
  category: "typography",
  keywords: ["rounded", "friendly", "education", "health"],
  font: {
    family: "Nunito",
    import: "Nunito",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/nunito",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nunito",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 1000,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 38,
    suits: "learning, health and products for families",
    goesWith: [
      {
        font: "font-lora",
        for: "longer texts",
      },
    ],
    copyright: "Copyright 2014 The Nunito Project Authors (https://github.com/googlefonts/nunito)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/nunito/OFL.txt",
  },
} as const satisfies Item;
