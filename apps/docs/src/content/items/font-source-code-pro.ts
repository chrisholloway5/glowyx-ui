import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-source-code-pro",
  title: "Source Code Pro",
  description: "A quiet code font that keeps signs such as 0 and O, or 1 and l, well apart.",
  category: "typography",
  keywords: ["code font", "adobe", "programming", "documentation"],
  font: {
    family: "Source Code Pro",
    import: "Source_Code_Pro",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/source-code-pro",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Source+Code+Pro",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 22,
    suits: "code and documentation, also in Greek and Cyrillic",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2010, 2012 Adobe Systems Incorporated (http://www.adobe.com/), with Reserved Font Name 'Source'. All Rights Reserved. Source is a trademark of Adobe Systems Incorporated in the United States and/or other countries.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sourcecodepro/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
