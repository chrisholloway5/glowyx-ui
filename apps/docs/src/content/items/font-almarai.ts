import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-almarai",
  title: "Almarai",
  description: "A clear Arabic sans, wide in its small shapes, for screens and packages.",
  category: "typography",
  keywords: ["arabic font", "food", "packaging", "app", "rtl"],
  font: {
    family: "Almarai",
    import: "Almarai",
    variable: "--font-arabic",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ar"], [lang|="ar"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/almarai",
    weights: ["400", "700"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Almarai",
  },
  about: {
    class: "sans",
    scripts: ["Arabic", "Latin"],
    languages: ["ar"],
    latinKb: 17,
    suits: "shops, delivery apps and product pages in Arabic",
    goesWith: [
      {
        font: "font-tajawal",
        for: "long texts",
      },
      {
        font: "font-noto-kufi-arabic",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2019 The Almarai Project Authors (https://github.com/JuergenWillrodt/Almarai)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/almarai/OFL.txt",
  },
} as const satisfies Item;
