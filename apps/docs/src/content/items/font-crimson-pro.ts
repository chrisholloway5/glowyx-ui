import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-crimson-pro",
  title: "Crimson Pro",
  description: "An old-style serif for books, small on the line and calm in long chapters.",
  category: "typography",
  keywords: ["garamond", "book", "textbook", "thesis"],
  font: {
    family: "Crimson Pro",
    import: "Crimson_Pro",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource-variable/crimson-pro",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Crimson+Pro",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 52,
    suits: "books, textbooks and long essays",
    goesWith: [
      {
        font: "font-work-sans",
        for: "headings",
      },
      {
        font: "font-ibm-plex-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2018 The Crimson Pro Project Authors (https://github.com/Fonthausen/CrimsonPro)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/crimsonpro/OFL.txt",
  },
} as const satisfies Item;
