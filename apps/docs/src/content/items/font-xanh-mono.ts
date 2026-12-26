import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-xanh-mono",
  title: "Xanh Mono",
  description: "A fixed-width face with the contrast of a book serif and a flowing italic.",
  category: "typography",
  keywords: ["vietnamese", "serif mono", "elegant", "didone"],
  notes: [noBold],
  font: {
    family: "Xanh Mono",
    import: "Xanh_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/xanh-mono",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Xanh+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    italic: true,
    latinKb: 17,
    suits: "poems, captions and quiet code samples",
    goesWith: [
      {
        font: "font-bodoni-moda",
        for: "headings",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The XanhMono Project Authors (https://github.com/yellow-type-foundry/xanhmono).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/xanhmono/OFL.txt",
  },
} as const satisfies Item;
