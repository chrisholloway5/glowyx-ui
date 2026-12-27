import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-reddit-sans",
  title: "Reddit Sans",
  description: "A humanist sans for threads and comments, with open, sturdy letters.",
  category: "typography",
  keywords: ["reddit", "community", "comments", "forum"],
  font: {
    family: "Reddit Sans",
    import: "Reddit_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/reddit-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Reddit+Sans",
  },
  about: {
    class: "sans",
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
    latinKb: 43,
    suits: "forums, comments and feeds",
    goesWith: [
      {
        font: "font-roboto-slab",
        for: "headings",
      },
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
    ],
    copyright:
      "Reddit Sans Copyright © 2020-23, Reddit, Inc. (https://github.com/reddit/redditsans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/redditsans/OFL.txt",
  },
} as const satisfies Item;
