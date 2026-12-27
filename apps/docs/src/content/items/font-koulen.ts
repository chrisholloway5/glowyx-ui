import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-koulen",
  title: "Koulen",
  description: "Tall, bold Khmer headline letters, with Latin capitals to match.",
  category: "typography",
  keywords: ["khmer font", "cambodia", "headline", "bold", "one weight"],
  notes: [noBold],
  font: {
    family: "Koulen",
    import: "Koulen",
    variable: "--font-khmer",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="km"], [lang|="km"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/koulen",
    weights: ["400"],
    subsets: ["khmer", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Koulen",
  },
  about: {
    class: "display",
    scripts: ["Khmer", "Latin"],
    languages: ["km"],
    latinKb: 8,
    suits: "news headlines and banners in Khmer",
    goesWith: [
      {
        font: "font-battambang",
        for: "text",
      },
      {
        font: "font-hanuman",
        for: "text",
      },
    ],
    copyright: "Copyright 2019 The Koulen Project Authors (https://github.com/danhhong/Koulen)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/koulen/OFL.txt",
  },
} as const satisfies Item;
