import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-fira-mono",
  title: "Fira Mono",
  description: "The code font of Mozilla's Fira family, before ligatures were added to it.",
  category: "typography",
  keywords: ["mozilla", "code font", "greek", "cyrillic", "no ligatures"],
  font: {
    family: "Fira Mono",
    import: "Fira_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/fira-mono",
    weights: ["400", "500", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fira+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek"],
    latinKb: 17,
    suits: "code without joined signs, also in Greek and Cyrillic",
    goesWith: [
      {
        font: "font-fira-sans",
        for: "text",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright: "Copyright (c) 2012-2013, The Mozilla Corporation and Telefonica S.A.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/firamono/OFL.txt",
  },
} as const satisfies Item;
