import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-gulzar",
  title: "Gulzar",
  description: "A nastaliq for Urdu made to be read on screens, with a Latin to match.",
  category: "typography",
  keywords: ["urdu font", "nastaliq", "pakistan", "rtl", "one weight"],
  notes: [noBold],
  font: {
    family: "Gulzar",
    import: "Gulzar",
    variable: "--font-urdu",
    fallback: "ui-serif, Georgia, serif",
    selector: '[lang|="ur"], [lang|="ur"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/gulzar",
    weights: ["400"],
    subsets: ["arabic", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gulzar",
  },
  about: {
    class: "serif",
    scripts: ["Arabic", "Latin"],
    languages: ["ur"],
    latinKb: 26,
    suits: "Urdu articles, poems and invitations",
    goesWith: [
      {
        font: "font-noto-nastaliq-urdu",
        for: "bold lines",
      },
      {
        font: "font-noto-sans",
        for: "the interface",
      },
    ],
    copyright: "Copyright 2021 The Gulzar Project Authors (https://github.com/simoncozens/Gulzar)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gulzar/OFL.txt",
  },
} as const satisfies Item;
