import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-fira-code",
  title: "Fira Code",
  description: "A code font that joins arrows and comparisons into single signs.",
  category: "typography",
  keywords: ["ligatures", "code font", "programming", "editor"],
  font: {
    family: "Fira Code",
    import: "Fira_Code",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/fira-code",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fira+Code",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 36,
    suits: "code blocks for readers who like ligatures",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2014-2020 The Fira Code Project Authors (https://github.com/tonsky/FiraCode)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/firacode/OFL.txt",
  },
} as const satisfies Item;
