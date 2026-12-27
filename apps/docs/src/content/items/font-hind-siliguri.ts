import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hind-siliguri",
  title: "Hind Siliguri",
  description: "The Bengali member of the Hind family, for controls and short texts.",
  category: "typography",
  keywords: ["bengali font", "bangla", "interface", "app"],
  font: {
    family: "Hind Siliguri",
    import: "Hind_Siliguri",
    variable: "--font-bengali",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="bn"], [lang|="as"], [lang|="bn"] :is(h1, h2, h3, h4, h5, h6), [lang|="as"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hind-siliguri",
    weights: ["400", "500", "600", "700"],
    subsets: ["bengali", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hind+Siliguri",
  },
  about: {
    class: "sans",
    scripts: ["Bengali", "Latin"],
    languages: ["bn", "as"],
    latinKb: 14,
    suits: "apps, forms and shops in Bengali",
    goesWith: [
      {
        font: "font-noto-serif-bengali",
        for: "reading",
      },
      {
        font: "font-hind",
        for: "Hindi beside it",
      },
    ],
    copyright: "Copyright (c) 2015 Indian Type Foundry (info@indiantypefoundry.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hindsiliguri/OFL.txt",
  },
} as const satisfies Item;
