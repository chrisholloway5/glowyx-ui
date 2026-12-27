import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-reddit-mono",
  title: "Reddit Mono",
  description: "A humanist mono from Reddit, for code between ordinary comments.",
  category: "typography",
  keywords: ["reddit", "forum", "code font", "community"],
  font: {
    family: "Reddit Mono",
    import: "Reddit_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/reddit-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Reddit+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 32,
    suits: "forums, chats and documentation with code",
    goesWith: [
      {
        font: "font-reddit-sans",
        for: "text",
      },
    ],
    copyright:
      "Reddit Sans Copyright © 2020-23, Reddit, Inc. (https://github.com/reddit/redditsans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/redditmono/OFL.txt",
  },
} as const satisfies Item;
