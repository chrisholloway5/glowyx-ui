import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hind-vadodara",
  title: "Hind Vadodara",
  description: "The Gujarati member of the Hind family, for controls and short texts.",
  category: "typography",
  keywords: ["gujarati font", "interface", "app", "form"],
  font: {
    family: "Hind Vadodara",
    import: "Hind_Vadodara",
    variable: "--font-gujarati",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="gu"], [lang|="gu"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hind-vadodara",
    weights: ["400", "500", "600", "700"],
    subsets: ["gujarati", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hind+Vadodara",
  },
  about: {
    class: "sans",
    scripts: ["Gujarati", "Latin"],
    languages: ["gu"],
    latinKb: 14,
    suits: "apps, forms and shops in Gujarati",
    goesWith: [
      {
        font: "font-rasa",
        for: "reading",
      },
      {
        font: "font-hind",
        for: "Hindi beside it",
      },
    ],
    copyright: "Copyright (c) 2015 Indian Type Foundry (info@indiantypefoundry.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hindvadodara/OFL.txt",
  },
} as const satisfies Item;
