import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-source-sans-3",
  title: "Source Sans 3",
  description: "A plain working sans for forms, reports and long documentation.",
  category: "typography",
  keywords: ["source sans pro", "adobe", "documentation", "forms"],
  font: {
    family: "Source Sans 3",
    import: "Source_Sans_3",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/source-sans-3",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Source+Sans+3",
  },
  about: {
    class: "sans",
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
    latinKb: 28,
    suits: "documentation, forms and reports",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "reading",
      },
      {
        font: "font-source-code-pro",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2010-2020 Adobe (http://www.adobe.com/), with Reserved Font Name 'Source'. All Rights Reserved. Source is a trademark of Adobe in the United States and/or other countries.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sourcesans3/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
