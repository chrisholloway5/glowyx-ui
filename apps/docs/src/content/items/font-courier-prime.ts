import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-courier-prime",
  title: "Courier Prime",
  description: "A typewriter face in the measure of Courier, for screenplays and letters.",
  category: "typography",
  keywords: ["courier", "typewriter", "screenplay", "script"],
  font: {
    family: "Courier Prime",
    import: "Courier_Prime",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/courier-prime",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Courier+Prime",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    italic: true,
    latinKb: 19,
    suits: "screenplays, letters and forms that look typed",
    goesWith: [
      {
        font: "font-public-sans",
        for: "the interface",
      },
    ],
    copyright:
      "Copyright 2015 The Courier Prime Project Authors (https://github.com/quoteunquoteapps/CourierPrime).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/courierprime/OFL.txt",
  },
} as const satisfies Item;
