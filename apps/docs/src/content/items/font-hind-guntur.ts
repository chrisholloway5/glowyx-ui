import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-hind-guntur",
  title: "Hind Guntur",
  description: "The Telugu member of the Hind family, for controls and short texts.",
  category: "typography",
  keywords: ["telugu font", "interface", "app", "form"],
  font: {
    family: "Hind Guntur",
    import: "Hind_Guntur",
    variable: "--font-telugu",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="te"], [lang|="te"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/hind-guntur",
    weights: ["400", "500", "600", "700"],
    subsets: ["telugu", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Hind+Guntur",
  },
  about: {
    class: "sans",
    scripts: ["Telugu", "Latin"],
    languages: ["te"],
    latinKb: 14,
    suits: "apps, forms and shops in Telugu",
    goesWith: [
      {
        font: "font-noto-serif-telugu",
        for: "reading",
      },
      {
        font: "font-hind",
        for: "Hindi beside it",
      },
    ],
    copyright: "Copyright (c) 2015 Indian Type Foundry (info@indiantypefoundry.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hindguntur/OFL.txt",
  },
} as const satisfies Item;
