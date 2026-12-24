import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-recursive",
  title: "Recursive",
  description: "One family that slides from strict to casual, and from natural to fixed widths.",
  category: "typography",
  keywords: ["variable font", "casual", "developer site", "code font"],
  notes: [
    {
      id: "code",
      title: "Code in the same family",
      text: 'The axis `MONO` turns it into a fixed-width font. In Next.js, load it with `axes: ["MONO"]`; elsewhere import `@fontsource-variable/recursive/mono.css` in place of the package\'s usual stylesheet. Then set the axis on code.',
      code: 'code,\npre {\n  font-family: var(--font-sans);\n  font-variation-settings: "MONO" 1;\n}',
      lang: "css",
    },
  ],
  font: {
    family: "Recursive",
    import: "Recursive",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/recursive",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Recursive",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "CASL",
        min: 0,
        max: 1,
        default: 0,
      },
      {
        tag: "CRSV",
        min: 0,
        max: 1,
        default: 0.5,
      },
      {
        tag: "MONO",
        min: 0,
        max: 1,
        default: 0,
      },
      {
        tag: "slnt",
        min: -15,
        max: 0,
        default: 0,
      },
      {
        tag: "wght",
        min: 300,
        max: 1000,
        default: 400,
      },
    ],
    axesCss: "full.css",
    latinKb: 56,
    suits: "developer sites that want one family for text and code",
    goesWith: [
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2020 The Recursive Project Authors (https://github.com/arrowtype/recursive)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/recursive/OFL.txt",
  },
} as const satisfies Item;
