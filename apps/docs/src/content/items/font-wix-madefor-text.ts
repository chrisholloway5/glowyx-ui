import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-wix-madefor-text",
  title: "Wix Madefor Text",
  description: "A sans drawn for the controls of a website builder, with cursive italics.",
  category: "typography",
  keywords: ["wix", "interface", "website builder", "italics"],
  font: {
    family: "Wix Madefor Text",
    import: "Wix_Madefor_Text",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/wix-madefor-text",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Wix+Madefor+Text",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 19,
    suits: "editors, forms and settings",
    goesWith: [
      {
        font: "font-dm-serif-display",
        for: "headings",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2023 The Wix Madefor Project Authors (https://github.com/wix/wixmadefor)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/wixmadefortext/OFL.txt",
  },
} as const satisfies Item;
