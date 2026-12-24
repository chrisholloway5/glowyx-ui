import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-space-mono",
  title: "Space Mono",
  description: "A geometric fixed-width face with a retro streak, for labels and short titles.",
  category: "typography",
  keywords: ["retro", "science fiction", "labels", "typewriter"],
  font: {
    family: "Space Mono",
    import: "Space_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/space-mono",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Space+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    italic: true,
    latinKb: 16,
    suits: "labels, titles and retro technology",
    goesWith: [
      {
        font: "font-space-grotesk",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2016 The Space Mono Project Authors (https://github.com/googlefonts/spacemono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/spacemono/OFL.txt",
  },
} as const satisfies Item;
