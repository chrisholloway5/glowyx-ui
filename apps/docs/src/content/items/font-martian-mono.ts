import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-martian-mono",
  title: "Martian Mono",
  description: "A wide, sturdy code font that you can also set narrower.",
  category: "typography",
  keywords: ["code font", "wide", "labels", "dark mode"],
  font: {
    family: "Martian Mono",
    import: "Martian_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/martian-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Martian+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 112.5,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 24,
    suits: "small labels and code on dark grounds",
    goesWith: [
      {
        font: "font-unbounded",
        for: "headings",
      },
      {
        font: "font-inter",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2021 The Martian Mono Project Authors (https://github.com/evilmartians/mono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/martianmono/OFL.txt",
  },
} as const satisfies Item;
