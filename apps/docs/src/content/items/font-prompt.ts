import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-prompt",
  title: "Prompt",
  description: "A wide, loopless Thai with a geometric Latin, for brands and headings.",
  category: "typography",
  keywords: ["thai font", "loopless", "geometric", "brand"],
  font: {
    family: "Prompt",
    import: "Prompt",
    variable: "--font-thai",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="th"], [lang|="th"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/prompt",
    weights: ["400", "500", "600", "700"],
    subsets: ["thai", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Prompt",
  },
  about: {
    class: "sans",
    scripts: ["Thai", "Latin", "Vietnamese"],
    languages: ["th"],
    italic: true,
    latinKb: 17,
    suits: "shops, adverts and landing pages in Thai",
    goesWith: [
      {
        font: "font-sarabun",
        for: "long Thai texts",
      },
      {
        font: "font-noto-sans-thai",
        for: "forms",
      },
    ],
    copyright: "Copyright (c) 2015, Cadson Demak (info@cadsondemak.com)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/prompt/OFL.txt",
  },
} as const satisfies Item;
