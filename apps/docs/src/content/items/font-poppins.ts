import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-poppins",
  title: "Poppins",
  description: "A geometric sans built on near-perfect circles, for short and bold words.",
  category: "typography",
  keywords: ["geometric sans", "round", "headings", "hindi", "posters"],
  font: {
    family: "Poppins",
    import: "Poppins",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/poppins",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Poppins",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Devanagari"],
    italic: true,
    latinKb: 8,
    suits: "headings, buttons, posters and pages in Hindi",
    goesWith: [
      {
        font: "font-lora",
        for: "body text",
      },
      {
        font: "font-open-sans",
        for: "body text",
      },
    ],
    copyright: "Copyright 2020 The Poppins Project Authors (https://github.com/itfoundry/Poppins)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/poppins/OFL.txt",
  },
} as const satisfies Item;
