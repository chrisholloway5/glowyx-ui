import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-noto-sans-adlam",
  title: "Noto Sans Adlam",
  description: "Joined letters for Adlam, the young alphabet of the Fulani.",
  category: "typography",
  keywords: ["adlam font", "fulani", "fulfulde", "west africa", "rtl"],
  font: {
    family: "Noto Sans Adlam",
    import: "Noto_Sans_Adlam",
    variable: "--font-adlam",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ff-Adlm"], [lang|="ff-Adlm"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/noto-sans-adlam",
    subsets: ["adlam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Noto+Sans+Adlam",
  },
  about: {
    class: "sans",
    scripts: ["Adlam", "Latin"],
    languages: ["ff-Adlm"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 16,
    suits: "texts and apps in Fulani",
    goesWith: [
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
      {
        font: "font-public-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2022 The Noto Project Authors (https://github.com/notofonts/adlam)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/notosansadlam/OFL.txt",
  },
} as const satisfies Item;
