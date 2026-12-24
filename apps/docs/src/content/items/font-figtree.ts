import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-figtree",
  title: "Figtree",
  description: "A simple, cheerful sans in a small file, for apps and start pages.",
  category: "typography",
  keywords: ["friendly", "lightweight", "app", "start page"],
  font: {
    family: "Figtree",
    import: "Figtree",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/figtree",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Figtree",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 20,
    suits: "start pages, apps and short product texts",
    goesWith: [
      {
        font: "font-fraunces",
        for: "headings",
      },
      {
        font: "font-geist-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2022 The Figtree Project Authors (https://github.com/erikdkennedy/figtree)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/figtree/OFL.txt",
  },
} as const satisfies Item;
