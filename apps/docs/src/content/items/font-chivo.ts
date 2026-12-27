import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-chivo",
  title: "Chivo",
  description: "A firm grotesque with short tails, elegant in text and hard-hitting in black.",
  category: "typography",
  keywords: ["grotesque", "news", "omnibus", "headline"],
  font: {
    family: "Chivo",
    import: "Chivo",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/chivo",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Chivo",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 34,
    suits: "news sites, sport and headlines",
    goesWith: [
      {
        font: "font-lora",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2019 The Chivo Project Authors (https://github.com/Omnibus-Type/Chivo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/chivo/OFL.txt",
  },
} as const satisfies Item;
