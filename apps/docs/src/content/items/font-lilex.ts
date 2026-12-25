import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-lilex",
  title: "Lilex",
  description: "IBM Plex Mono with ligatures, Greek and an axis for its weight.",
  category: "typography",
  keywords: ["plex mono", "ligatures", "powerline", "code font"],
  font: {
    family: "Lilex",
    import: "Lilex",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/lilex",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Lilex",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 39,
    suits: "code with joined arrows, prompts and terminals",
    goesWith: [
      {
        font: "font-ibm-plex-sans",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2019 The Lilex Project Authors (https://github.com/mishamyrt/Lilex)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lilex/OFL.txt",
  },
} as const satisfies Item;
