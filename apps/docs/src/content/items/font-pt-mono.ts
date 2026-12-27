import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pt-mono",
  title: "PT Mono",
  description: "A fixed-width face for Russian forms, tables and worksheets.",
  category: "typography",
  keywords: ["cyrillic", "russian", "forms", "tables", "one weight"],
  notes: [noBold],
  font: {
    family: "PT Mono",
    import: "PT_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/pt-mono",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/PT+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic"],
    latinKb: 27,
    suits: "receipts, lists and code in Cyrillic languages",
    goesWith: [
      {
        font: "font-pt-sans",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2011, ParaType Ltd. (http://www.paratype.com/public), with Reserved Font Names "PT Sans", "PT Serif", "PT Mono" and "ParaType".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/ptmono/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
