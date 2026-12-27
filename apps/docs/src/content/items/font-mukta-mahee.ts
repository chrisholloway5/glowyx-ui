import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mukta-mahee",
  title: "Mukta Mahee",
  description: "Mukta for Gurmukhi: an even sans for Punjabi text and controls.",
  category: "typography",
  keywords: ["punjabi font", "gurmukhi", "body text", "app"],
  font: {
    family: "Mukta Mahee",
    import: "Mukta_Mahee",
    variable: "--font-gurmukhi",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="pa"], [lang|="pa"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/mukta-mahee",
    weights: ["400", "500", "600", "700"],
    subsets: ["gurmukhi", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mukta+Mahee",
  },
  about: {
    class: "sans",
    scripts: ["Gurmukhi", "Latin"],
    languages: ["pa"],
    latinKb: 22,
    suits: "sites and apps in Punjabi",
    goesWith: [
      {
        font: "font-noto-serif-gurmukhi",
        for: "reading",
      },
      {
        font: "font-mukta",
        for: "Hindi beside it",
      },
    ],
    copyright: "Copyright (c) 2017, Ek Type. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/muktamahee/OFL.txt",
  },
} as const satisfies Item;
