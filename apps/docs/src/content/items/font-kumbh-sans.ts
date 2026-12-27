import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kumbh-sans",
  title: "Kumbh Sans",
  description: "A geometric sans whose small letters stand two thirds as high as its capitals.",
  category: "typography",
  keywords: ["geometric sans", "startup", "app", "wide"],
  font: {
    family: "Kumbh Sans",
    import: "Kumbh_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/kumbh-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kumbh+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "YOPQ",
        min: 40,
        max: 300,
        default: 300,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "yopq.css",
    latinKb: 29,
    suits: "start pages and mobile apps",
    goesWith: [
      {
        font: "font-lora",
        for: "reading",
      },
      {
        font: "font-space-mono",
        for: "labels",
      },
    ],
    copyright:
      "Copyright 2020 The KumbhSans Project Authors (https://github.com/xconsau/KumbhSans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kumbhsans/OFL.txt",
  },
} as const satisfies Item;
