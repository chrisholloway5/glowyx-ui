import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-azeret-mono",
  title: "Azeret Mono",
  description: "A wide, even mono after the letters that scanners read, in nine weights.",
  category: "typography",
  keywords: ["ocr", "operating system", "code font", "wide"],
  font: {
    family: "Azeret Mono",
    import: "Azeret_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/azeret-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Azeret+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 25,
    suits: "technical labels, large figures and code",
    goesWith: [
      {
        font: "font-epilogue",
        for: "text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright: "Copyright 2021 The Azeret Project Authors (https://github.com/displaay/azeret)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/azeretmono/OFL.txt",
  },
} as const satisfies Item;
