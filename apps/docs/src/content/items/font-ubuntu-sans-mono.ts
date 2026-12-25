import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ubuntu-sans-mono",
  title: "Ubuntu Sans Mono",
  description: "The terminal font of Ubuntu, with the same spurless letters as its sans.",
  category: "typography",
  keywords: ["ubuntu", "linux", "terminal", "code font"],
  font: {
    family: "Ubuntu Sans Mono",
    import: "Ubuntu_Sans_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/ubuntu-sans-mono",
    subsets: ["latin"],
    licence: "UFL-1.0",
    source: "https://fonts.google.com/specimen/Ubuntu+Sans+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Greek"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 22,
    suits: "terminals, shell commands and Linux guides",
    goesWith: [
      {
        font: "font-ubuntu-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011, 2022, 2023 Canonical Ltd.  Licensed under the Ubuntu Font Licence 1.0",
    licenceText: "https://github.com/google/fonts/blob/main/ufl/ubuntusansmono/LICENCE.txt",
  },
} as const satisfies Item;
