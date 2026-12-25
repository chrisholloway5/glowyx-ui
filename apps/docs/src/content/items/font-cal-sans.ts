import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-cal-sans",
  title: "Cal Sans",
  description: "A tight geometric headline sans, drawn for a scheduling app.",
  category: "typography",
  keywords: ["calendar", "geometric sans", "startup", "landing page", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Cal Sans",
    import: "Cal_Sans",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/cal-sans",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cal+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 20,
    suits: "product headlines and landing pages",
    goesWith: [
      {
        font: "font-inter",
        for: "text",
      },
      {
        font: "font-geist",
        for: "text",
      },
    ],
    copyright: "Copyright 2021 The Cal Sans Project Authors (https://github.com/calcom/sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/calsans/OFL.txt",
  },
} as const satisfies Item;
