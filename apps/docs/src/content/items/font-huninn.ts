import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-huninn",
  title: "Huninn",
  description: "A round-ended Chinese sans cut for Taiwan, with its phonetic signs.",
  category: "typography",
  keywords: ["taiwan", "traditional chinese", "rounded", "bopomofo", "one weight"],
  notes: [noBold],
  font: {
    family: "Huninn",
    import: "Huninn",
    variable: "--font-chinese-traditional",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector:
      '[lang|="zh-Hant"], [lang|="zh-TW"], [lang|="zh-HK"], [lang|="zh-MO"], [lang|="zh-Hant"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-TW"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-HK"] :is(h1, h2, h3, h4, h5, h6), [lang|="zh-MO"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/huninn",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Huninn",
  },
  about: {
    class: "sans",
    scripts: ["Traditional Chinese", "Cyrillic", "Latin", "Vietnamese"],
    languages: ["zh-Hant", "zh-TW", "zh-HK", "zh-MO"],
    latinKb: 18,
    sliced: true,
    suits: "friendly shops, schools and labels in Taiwan",
    goesWith: [
      {
        font: "font-noto-sans-tc",
        for: "long texts",
      },
      {
        font: "font-nunito",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright 2025 The Huninn Project Authors (https://github.com/justfont/Huninn)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/huninn/OFL.txt",
  },
} as const satisfies Item;
