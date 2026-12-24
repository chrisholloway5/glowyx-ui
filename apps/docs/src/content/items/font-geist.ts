import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-geist",
  title: "Geist",
  description: "A crisp, even sans for developer sites, with a code font to match.",
  category: "typography",
  keywords: ["vercel", "developer tools", "documentation", "product site"],
  font: {
    family: "Geist",
    import: "Geist",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/geist",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Geist",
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
    italic: true,
    latinKb: 29,
    suits: "product sites, developer tools and documentation",
    goesWith: [
      {
        font: "font-geist-mono",
        for: "code",
      },
      {
        font: "font-newsreader",
        for: "long texts",
      },
    ],
    copyright:
      "Copyright 2024 The Geist Project Authors (https://github.com/vercel/geist-font.git)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/geist/OFL.txt",
  },
} as const satisfies Item;
