import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-roboto-condensed",
  title: "Roboto Condensed",
  description: "A narrow Roboto for dense tables, timetables and chart labels.",
  category: "typography",
  keywords: ["narrow", "tables", "charts", "timetable"],
  font: {
    family: "Roboto Condensed",
    import: "Roboto_Condensed",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/roboto-condensed",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Roboto+Condensed",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 51,
    suits: "dense tables, charts, sports and timetables",
    goesWith: [
      {
        font: "font-roboto",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2011 The Roboto Project Authors (https://github.com/googlefonts/roboto-classic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/robotocondensed/OFL.txt",
  },
} as const satisfies Item;
