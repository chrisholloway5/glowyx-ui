import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-bricolage-grotesque",
  title: "Bricolage Grotesque",
  description: "An expressive grotesque whose odd joints show at large sizes.",
  category: "typography",
  keywords: ["quirky", "culture", "magazine", "headings"],
  font: {
    family: "Bricolage Grotesque",
    import: "Bricolage_Grotesque",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/bricolage-grotesque",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Bricolage+Grotesque",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "opsz",
        min: 12,
        max: 96,
        default: 14,
      },
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "standard.css",
    latinKb: 40,
    suits: "headings, culture and magazines",
    goesWith: [
      {
        font: "font-inter",
        for: "body text",
      },
      {
        font: "font-work-sans",
        for: "body text",
      },
    ],
    copyright:
      "Copyright 2022 The Bricolage Grotesque Project Authors (https://github.com/ateliertriay/bricolage)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/bricolagegrotesque/OFL.txt",
  },
} as const satisfies Item;
