import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hind",
  title: "Hind",
  description: "A clear Devanagari sans made for app controls, open and evenly dark.",
  category: "typography",
  keywords: ["hindi font", "devanagari", "interface", "app"],
  font: {
    family: "Hind",
    import: "Hind",
    variable: "--font-devanagari",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="hi"], [lang|="mr"], [lang|="ne"], [lang|="hi"] :is(h1, h2, h3, h4, h5, h6), [lang|="mr"] :is(h1, h2, h3, h4, h5, h6), [lang|="ne"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hind",
    weights: ["400", "500", "600", "700"],
    subsets: ["devanagari", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hind",
  },
  about: {
    class: "sans",
    scripts: ["Devanagari", "Latin"],
    languages: ["hi", "mr", "ne"],
    latinKb: 16,
    suits: "apps, forms and menus in Hindi",
    goesWith: [
      {
        font: "font-karma",
        for: "reading",
      },
      {
        font: "font-martel",
        for: "reading",
      },
    ],
    copyright: "Copyright (c) 2014, Indian Type Foundry (info@indiantypefoundry.com).",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hind/OFL.txt",
  },
} as const satisfies Item;
