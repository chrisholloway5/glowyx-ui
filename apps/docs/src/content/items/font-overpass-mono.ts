import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-overpass-mono",
  title: "Overpass Mono",
  description: "The road-sign letters of Overpass on a fixed width, for code and codes.",
  category: "typography",
  keywords: ["highway gothic", "code font", "terminal", "transport"],
  font: {
    family: "Overpass Mono",
    import: "Overpass_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/overpass-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Overpass+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 21,
    suits: "code, timetables and serial numbers",
    goesWith: [
      {
        font: "font-overpass",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2021 The Overpass Project Authors (https://github.com/RedHatOfficial/Overpass)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/overpassmono/OFL.txt",
  },
} as const satisfies Item;
