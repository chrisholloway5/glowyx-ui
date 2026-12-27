import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-aleo",
  title: "Aleo",
  description: "Lato's slab-serif companion, with the same half-round corners.",
  category: "typography",
  keywords: ["lato", "slab serif", "friendly", "report"],
  font: {
    family: "Aleo",
    import: "Aleo",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/aleo",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Aleo",
  },
  about: {
    class: "slab",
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
    latinKb: 36,
    suits: "headings and texts beside Lato",
    goesWith: [
      {
        font: "font-lato",
        for: "text",
      },
      {
        font: "font-source-code-pro",
        for: "code",
      },
    ],
    copyright: "Copyright 2018 The Aleo Project Authors (https://github.com/AlessioLaiso/aleo)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/aleo/OFL.txt",
  },
} as const satisfies Item;
