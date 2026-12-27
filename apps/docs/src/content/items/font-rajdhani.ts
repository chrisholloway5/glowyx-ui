import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-rajdhani",
  title: "Rajdhani",
  description: "A squared, narrow sans for technical titles in Latin and Devanagari.",
  category: "typography",
  keywords: ["hindi", "squared", "technical", "dashboard", "game"],
  font: {
    family: "Rajdhani",
    import: "Rajdhani",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/rajdhani",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rajdhani",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Devanagari"],
    latinKb: 15,
    suits: "dashboards, games and sport",
    goesWith: [
      {
        font: "font-mukta",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rajdhani/OFL.txt",
  },
} as const satisfies Item;
