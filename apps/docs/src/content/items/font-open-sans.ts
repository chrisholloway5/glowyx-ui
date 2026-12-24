import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-open-sans",
  title: "Open Sans",
  description: "An open, friendly sans for body text, services and emails.",
  category: "typography",
  keywords: ["body text", "email", "public service", "greek", "hebrew"],
  font: {
    family: "Open Sans",
    import: "Open_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/open-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Open+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 48,
    suits: "body text, public services and emails",
    goesWith: [
      {
        font: "font-merriweather",
        for: "headings",
      },
      {
        font: "font-montserrat",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2020 The Open Sans Project Authors (https://github.com/googlefonts/opensans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/opensans/OFL.txt",
  },
} as const satisfies Item;
