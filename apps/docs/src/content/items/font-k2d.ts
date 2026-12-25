import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-k2d",
  title: "K2D",
  description: "A modern Thai with traditional loops, neat in apps and short articles.",
  category: "typography",
  keywords: ["thai font", "looped", "modern", "app"],
  font: {
    family: "K2D",
    import: "K2D",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/k2d",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/K2D",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 13,
    suits: "apps, schools and short articles in Thai",
    goesWith: [
      {
        font: "font-taviraj",
        for: "reading",
      },
      {
        font: "font-prompt",
        for: "headings",
      },
    ],
    copyright: "Copyright 2018 The K2D Project Authors (https://github.com/cadsondemak/K2D)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/k2d/OFL.txt",
  },
} as const satisfies Item;
