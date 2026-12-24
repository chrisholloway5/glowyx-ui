import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cascadia-code",
  title: "Cascadia Code",
  description: "Microsoft's terminal font, with ligatures and letters for Arabic and Hebrew.",
  category: "typography",
  keywords: ["microsoft", "windows terminal", "ligatures", "code font"],
  font: {
    family: "Cascadia Code",
    import: "Cascadia_Code",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/cascadia-code",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cascadia+Code",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Arabic", "Braille", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 49,
    suits: "terminals and code with comments in many scripts",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2019 - Present, Microsoft Corporation, with Reserved Font Name Cascadia Code.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cascadiacode/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
