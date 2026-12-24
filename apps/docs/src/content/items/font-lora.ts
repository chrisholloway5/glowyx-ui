import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-lora",
  title: "Lora",
  description: "A serif with brushed curves and moderate contrast, for stories and blogs.",
  category: "typography",
  keywords: ["blog", "story", "invitation", "reading"],
  font: {
    family: "Lora",
    import: "Lora",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/lora",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lora",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 37,
    suits: "stories, blogs and invitations",
    goesWith: [
      {
        font: "font-poppins",
        for: "headings",
      },
      {
        font: "font-plus-jakarta-sans",
        for: "headings",
      },
    ],
    copyright:
      'Copyright 2011 The Lora Project Authors (https://github.com/cyrealtype/Lora-Cyrillic), with Reserved Font Name "Lora".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lora/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
