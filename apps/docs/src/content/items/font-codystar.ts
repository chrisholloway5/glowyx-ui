import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-codystar",
  title: "Codystar",
  description: "Capitals made of small dots, like bulbs round a theatre sign.",
  category: "typography",
  keywords: ["light bulbs", "theatre", "broadway", "dotted", "starry"],
  notes: [oneWeight],
  font: {
    family: "Codystar",
    import: "Codystar",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/codystar",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Codystar",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 39,
    suits: "shows, Las Vegas looks and large words",
    goesWith: [
      {
        font: "font-josefin-sans",
        for: "text",
      },
      {
        font: "font-raleway",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012, Font Diner (www.fontdiner.com), with Reserved Font Name "Codystar".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/codystar/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
