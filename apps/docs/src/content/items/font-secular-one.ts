import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-secular-one",
  title: "Secular One",
  description: "A dark humanist Hebrew sans in one weight, for headings.",
  category: "typography",
  keywords: ["hebrew font", "bold", "headline", "rtl", "one weight"],
  notes: [noBold],
  font: {
    family: "Secular One",
    import: "Secular_One",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/secular-one",
    weights: ["400"],
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Secular+One",
  },
  about: {
    class: "sans",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    latinKb: 20,
    suits: "Hebrew headings, buttons and posters",
    goesWith: [
      {
        font: "font-assistant",
        for: "text",
      },
      {
        font: "font-alef",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The Secular One Project Authors (https://github.com/googlefonts/secular)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/secularone/OFL.txt",
  },
} as const satisfies Item;
