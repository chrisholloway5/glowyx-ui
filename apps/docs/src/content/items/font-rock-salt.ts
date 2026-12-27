import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-rock-salt",
  title: "Rock Salt",
  description: "Rough felt-tip capitals with a dry edge, wide and full of nerve.",
  category: "typography",
  keywords: ["felt tip", "rough", "rock", "signature", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Rock Salt",
    import: "Rock_Salt",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/rock-salt",
    weights: ["400"],
    subsets: ["latin"],
    licence: "Apache-2.0",
    source: "https://fonts.google.com/specimen/Rock+Salt",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin"],
    latinKb: 58,
    suits: "bands, travel diaries and short signatures",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-oswald",
        for: "second lines",
      },
    ],
    copyright: "Copyright (c) 2010 by Font Diner, Inc DBA Sideshow. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/apache/rocksalt/LICENSE.txt",
  },
} as const satisfies Item;
