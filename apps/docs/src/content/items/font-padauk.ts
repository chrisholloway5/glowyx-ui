import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-padauk",
  title: "Padauk",
  description: "A round Burmese that also writes Myanmar's minority languages.",
  category: "typography",
  keywords: ["burmese font", "myanmar", "shan", "karen", "sil"],
  font: {
    family: "Padauk",
    import: "Padauk",
    variable: "--font-myanmar",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="my"], [lang|="my"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/padauk",
    weights: ["400", "700"],
    subsets: ["myanmar", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Padauk",
  },
  about: {
    class: "sans",
    scripts: ["Myanmar", "Latin"],
    languages: ["my"],
    latinKb: 9,
    suits: "texts in Burmese and the languages of Myanmar",
    goesWith: [
      {
        font: "font-noto-sans-myanmar",
        for: "heavy weights",
      },
      {
        font: "font-gentium-plus",
        for: "Latin letters",
      },
    ],
    copyright:
      'Copyright 2007-2022 SIL International (www.sil.org) with Reserved Font Names "Padauk", "Namkio" and "Deemawso".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/padauk/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
