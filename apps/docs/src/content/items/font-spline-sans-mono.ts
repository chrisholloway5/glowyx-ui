import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-spline-sans-mono",
  title: "Spline Sans Mono",
  description: "A cool fixed-width grotesque for order numbers, receipts and code.",
  category: "typography",
  keywords: ["receipt", "order number", "code font", "checkout"],
  font: {
    family: "Spline Sans Mono",
    import: "Spline_Sans_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/spline-sans-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Spline+Sans+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 36,
    suits: "receipts, order numbers and code",
    goesWith: [
      {
        font: "font-spline-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2022 The Spline Sans Mono Project Authors (https://github.com/SorkinType/SplineSansMono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/splinesansmono/OFL.txt",
  },
} as const satisfies Item;
