import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-baloo-2",
  title: "Baloo 2",
  description: "A soft, bouncing Devanagari display face with a round Latin beside it.",
  category: "typography",
  keywords: ["hindi font", "marathi", "round", "kids", "friendly"],
  font: {
    family: "Baloo 2",
    import: "Baloo_2",
    variable: "--font-devanagari",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/baloo-2",
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Baloo+2",
  },
  about: {
    class: "display",
    scripts: ["Devanagari", "Latin", "Vietnamese"],
    languages: ["hi", "mr", "ne"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 32,
    suits: "children, snacks and games in Hindi or Marathi",
    goesWith: [
      {
        font: "font-hind",
        for: "text",
      },
      {
        font: "font-mukta",
        for: "text",
      },
    ],
    copyright: "Copyright 2019 The Baloo 2 Project Authors (https://github.com/EkType/Baloo2)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/baloo2/OFL.txt",
  },
} as const satisfies Item;
