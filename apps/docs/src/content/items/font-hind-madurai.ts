import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hind-madurai",
  title: "Hind Madurai",
  description: "The Tamil member of the Hind family, for controls and short texts.",
  category: "typography",
  keywords: ["tamil font", "interface", "app", "form"],
  font: {
    family: "Hind Madurai",
    import: "Hind_Madurai",
    variable: "--font-tamil",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ta"], [lang|="ta"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hind-madurai",
    weights: ["400", "500", "600", "700"],
    subsets: ["tamil", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hind+Madurai",
  },
  about: {
    class: "sans",
    scripts: ["Tamil", "Latin"],
    languages: ["ta"],
    latinKb: 14,
    suits: "apps, forms and shops in Tamil",
    goesWith: [
      {
        font: "font-noto-serif-tamil",
        for: "reading",
      },
      {
        font: "font-hind",
        for: "Hindi beside it",
      },
    ],
    copyright: "Copyright (c) 2015 Indian Type Foundry (info@indiantypefoundry.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hindmadurai/OFL.txt",
  },
} as const satisfies Item;
