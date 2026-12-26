import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-dongle",
  title: "Dongle",
  description: "Small, round Korean letters that leave the usual square; set it large.",
  category: "typography",
  keywords: ["korean font", "hangul", "round", "cute", "playful"],
  font: {
    family: "Dongle",
    import: "Dongle",
    variable: "--font-korean",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ko"], [lang|="ko"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/dongle",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Dongle",
  },
  about: {
    class: "display",
    scripts: ["Korean", "Latin", "Vietnamese"],
    languages: ["ko"],
    latinKb: 13,
    sliced: true,
    suits: "children, games and stickers in Korean",
    goesWith: [
      {
        font: "font-jua",
        for: "headings",
      },
      {
        font: "font-nanum-gothic",
        for: "text",
      },
    ],
    copyright: "Copyright 2021 The Dongle Project Authors (https://github.com/yangheeryu/Dongle)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dongle/OFL.txt",
  },
} as const satisfies Item;
