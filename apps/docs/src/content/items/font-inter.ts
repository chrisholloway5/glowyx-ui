import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-inter",
  title: "Inter",
  description: "A neutral sans drawn for screens, clear in dense tables and small labels.",
  category: "typography",
  keywords: ["ui font", "interface", "dashboard", "app", "helvetica alternative"],
  font: {
    family: "Inter",
    import: "Inter",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/inter",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Inter",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 14,
        max: 32,
        default: 14,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "opsz.css",
    italic: true,
    latinKb: 47,
    suits: "dashboards, forms, tables and dense tools",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "reading",
      },
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt",
  },
} as const satisfies Item;
