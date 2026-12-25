import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hind-mysuru",
  title: "Hind Mysuru",
  description: "The Kannada member of the Hind family, for controls and short texts.",
  category: "typography",
  keywords: ["kannada font", "interface", "app", "form"],
  font: {
    family: "Hind Mysuru",
    import: "Hind_Mysuru",
    variable: "--font-kannada",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="kn"], [lang|="kn"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hind-mysuru",
    weights: ["400", "500", "600", "700"],
    subsets: ["kannada", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hind+Mysuru",
  },
  about: {
    class: "sans",
    scripts: ["Kannada", "Latin"],
    languages: ["kn"],
    latinKb: 7,
    suits: "apps, forms and shops in Kannada",
    goesWith: [
      {
        font: "font-noto-serif-kannada",
        for: "reading",
      },
      {
        font: "font-hind",
        for: "Hindi beside it",
      },
    ],
    copyright: "Copyright (c) 2015 Indian Type Foundry (info@indiantypefoundry.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hindmysuru/OFL.txt",
  },
} as const satisfies Item;
