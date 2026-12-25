import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-cutive-mono",
  title: "Cutive Mono",
  description: "A thin electric-typewriter face with wide slabs, after IBM's Executive.",
  category: "typography",
  keywords: ["typewriter", "ibm executive", "letter", "slab"],
  notes: [noBold],
  font: {
    family: "Cutive Mono",
    import: "Cutive_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/cutive-mono",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cutive+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    latinKb: 21,
    suits: "letters, recipes and film credits",
    goesWith: [
      {
        font: "font-lora",
        for: "headings",
      },
      {
        font: "font-eb-garamond",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2012 The Cutive Project Authors (https://github.com/googlefonts/cutivemono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cutivemono/OFL.txt",
  },
} as const satisfies Item;
