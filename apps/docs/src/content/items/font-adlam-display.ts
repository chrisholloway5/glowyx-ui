import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-adlam-display",
  title: "ADLaM Display",
  description: "A heavy display face for Fulani headlines, with an Adlam and a Latin half.",
  category: "typography",
  keywords: ["adlam font", "fulani", "fulfulde", "headline", "rtl", "one weight"],
  notes: [noBold],
  font: {
    family: "ADLaM Display",
    import: "ADLaM_Display",
    variable: "--font-adlam",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="ff-Adlm"], [lang|="ff-Adlm"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource/adlam-display",
    weights: ["400"],
    subsets: ["adlam", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/ADLaM+Display",
  },
  about: {
    class: "display",
    scripts: ["Adlam", "Latin"],
    languages: ["ff-Adlm"],
    latinKb: 23,
    suits: "headlines, schools and culture in Fulani",
    goesWith: [
      {
        font: "font-noto-sans-adlam",
        for: "text",
      },
      {
        font: "font-noto-sans",
        for: "Latin letters",
      },
    ],
    copyright: "Copyright (c) 2022 by Microsoft. All rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/adlamdisplay/OFL.txt",
  },
} as const satisfies Item;
