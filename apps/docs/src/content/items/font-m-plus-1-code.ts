import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-m-plus-1-code",
  title: "M PLUS 1 Code",
  description: "A code font whose Japanese signs are exactly twice as wide as its Latin ones.",
  category: "typography",
  keywords: ["japanese code font", "programming", "cjk", "columns"],
  font: {
    family: "M PLUS 1 Code",
    import: "M_PLUS_1_Code",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/m-plus-1-code",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/M+PLUS+1+Code",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Japanese", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 20,
    sliced: true,
    suits: "code with Japanese comments, and tables",
    goesWith: [
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
    ],
    copyright: "Copyright 2021 The M+ FONTS Project Authors (https://github.com/coz-m/MPLUS_FONTS)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mplus1code/OFL.txt",
  },
} as const satisfies Item;
