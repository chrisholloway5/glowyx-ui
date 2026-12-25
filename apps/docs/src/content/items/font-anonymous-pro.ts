import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-anonymous-pro",
  title: "Anonymous Pro",
  description: "A coder's font after a Macintosh bitmap of the 1990s, with a slashed zero.",
  category: "typography",
  keywords: ["code font", "macintosh", "slashed zero", "greek", "cyrillic"],
  font: {
    family: "Anonymous Pro",
    import: "Anonymous_Pro",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource/anonymous-pro",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Anonymous+Pro",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek"],
    italic: true,
    latinKb: 17,
    suits: "code, logs and plain-text pages",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright (c) 2009, Mark Simonson (http://www.ms-studio.com, mark@marksimonson.com), with Reserved Font Name Anonymous Pro.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/anonymouspro/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
