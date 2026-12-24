import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-quicksand",
  title: "Quicksand",
  description: "A light sans of circles and rounded ends, for short words from 16 px.",
  category: "typography",
  keywords: ["rounded", "children", "friendly", "geometric sans"],
  font: {
    family: "Quicksand",
    import: "Quicksand",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/quicksand",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Quicksand",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 28,
    suits: "short texts about children, home and food",
    goesWith: [
      {
        font: "font-nunito",
        for: "longer texts",
      },
    ],
    copyright:
      "Copyright 2011 The Quicksand Project Authors (https://github.com/andrew-paglinawan/QuicksandFamily), with Reserved Font Name “Quicksand”.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/quicksand/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
