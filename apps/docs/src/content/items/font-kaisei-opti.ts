import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kaisei-opti",
  title: "Kaisei Opti",
  description: "A breezy Japanese display mincho with soft, swelling strokes.",
  category: "typography",
  keywords: ["japanese font", "mincho", "display", "retro", "cosmetics"],
  font: {
    family: "Kaisei Opti",
    import: "Kaisei_Opti",
    variable: "--font-japanese",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ja"], [lang|="ja"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/kaisei-opti",
    weights: ["400", "500", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kaisei+Opti",
  },
  about: {
    class: "serif",
    scripts: ["Japanese", "Cyrillic", "Latin"],
    languages: ["ja"],
    latinKb: 35,
    sliced: true,
    suits: "cosmetics, sweets and shop titles in Japanese",
    goesWith: [
      {
        font: "font-zen-kaku-gothic-new",
        for: "text",
      },
      {
        font: "font-noto-sans-jp",
        for: "text",
      },
    ],
    copyright: "Copyright 2020 The Kaisei Project Authors (https://github.com/Font-Kai/Kaisei)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kaiseiopti/OFL.txt",
  },
} as const satisfies Item;
