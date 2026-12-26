import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-handjet",
  title: "Handjet",
  description: "Letters printed dot by dot, in any of 23 dot shapes and six alphabets.",
  category: "typography",
  keywords: ["dot matrix", "modular", "receipt", "armenian", "arabic", "hebrew"],
  font: {
    family: "Handjet",
    import: "Handjet",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/handjet",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Handjet",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Arabic", "Armenian", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    axes: [
      {
        tag: "ELGR",
        min: 1,
        max: 2,
        default: 1,
      },
      {
        tag: "ELSH",
        min: 0,
        max: 16,
        default: 2,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "full.css",
    latinKb: 7,
    suits: "tickets, best-before dates and moving titles",
    goesWith: [
      {
        font: "font-space-mono",
        for: "text",
      },
      {
        font: "font-noto-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2018 The Handjet Project Authors (https://github.com/rosettatype/Handjet/)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/handjet/OFL.txt",
  },
} as const satisfies Item;
