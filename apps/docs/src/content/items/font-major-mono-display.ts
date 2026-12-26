import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-major-mono-display",
  title: "Major Mono Display",
  description:
    "Small letters as thin capitals, capitals as constructivist signs, all of one width.",
  category: "typography",
  keywords: ["constructivist", "unicase", "poster", "geometric"],
  notes: [noBold],
  font: {
    family: "Major Mono Display",
    import: "Major_Mono_Display",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/major-mono-display",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Major+Mono+Display",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 17,
    suits: "posters, titles and short experiments",
    goesWith: [
      {
        font: "font-space-mono",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2018 The Major Mono Project Authors (https://github.com/googlefonts/majormono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/majormonodisplay/OFL.txt",
  },
} as const satisfies Item;
