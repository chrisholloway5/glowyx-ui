import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-ubuntu-sans",
  title: "Ubuntu Sans",
  description: "The Ubuntu desktop's own sans, whose n, m and u have no spurs.",
  category: "typography",
  keywords: ["ubuntu", "linux", "desktop", "open source"],
  font: {
    family: "Ubuntu Sans",
    import: "Ubuntu_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/ubuntu-sans",
    subsets: ["latin"],
    licence: "UFL-1.0",
    source: "https://fonts.google.com/specimen/Ubuntu+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 40,
    suits: "Linux projects, tools and documentation",
    goesWith: [
      {
        font: "font-source-code-pro",
        for: "code",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2011, 2022, 2023 Canonical Ltd. Licensed under the Ubuntu Font Licence 1.0",
    licenceText: "https://github.com/google/fonts/blob/main/ufl/ubuntusans/LICENCE.txt",
  },
} as const satisfies Item;
