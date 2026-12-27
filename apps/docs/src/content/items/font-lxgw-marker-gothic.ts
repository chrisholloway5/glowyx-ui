import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-lxgw-marker-gothic",
  title: "LXGW Marker Gothic",
  description: "A felt-pen Chinese after a Japanese original, square and cheerful.",
  category: "typography",
  keywords: ["chinese font", "marker", "casual", "comic", "one weight"],
  notes: [noBold],
  font: {
    family: "LXGW Marker Gothic",
    import: "LXGW_Marker_Gothic",
    variable: "--font-chinese-traditional",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/lxgw-marker-gothic",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/LXGW+Marker+Gothic",
  },
  about: {
    class: "sans",
    scripts: ["Traditional Chinese", "Cyrillic", "Greek", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    latinKb: 9,
    sliced: true,
    suits: "comics, notes and headings in Chinese",
    goesWith: [
      {
        font: "font-noto-sans-tc",
        for: "text",
      },
      {
        font: "font-huninn",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2024 The LXGW Marker Gothic Project Authors (https://github.com/lxgw/LxgwMarkerGothic)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/lxgwmarkergothic/OFL.txt",
  },
} as const satisfies Item;
