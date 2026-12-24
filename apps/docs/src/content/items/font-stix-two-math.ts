import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-stix-two-math",
  title: "STIX Two Math",
  description: "The signs of mathematics, for formulas written in MathML.",
  category: "typography",
  keywords: ["mathml", "formula", "equation", "maths"],
  notes: [
    {
      id: "all-signs",
      title: "All signs, outside Next.js",
      text: "The package's usual stylesheet gives the font for letters and digits only, so signs such as ∑ and ∫ stay in another font. Import `latin.css` in its place, which has no such limit. In Next.js there is nothing to change.",
      code: '@import "@fontsource/stix-two-math/latin.css";',
      lang: "css",
    },
  ],
  font: {
    family: "STIX Two Math",
    import: "STIX_Two_Math",
    variable: "--font-math",
    fallback: "math",
    selector: "math",
    dependency: "@fontsource/stix-two-math",
    weights: ["400"],
    subsets: [],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/STIX+Two+Math",
  },
  about: {
    class: "serif",
    scripts: ["Maths"],
    latinKb: 394,
    suits: "formulas on pages with STIX Two Text",
    goesWith: [
      {
        font: "font-stix-two-text",
        for: "the words",
      },
    ],
    copyright:
      'Copyright 2001-2021 The STIX Fonts Project Authors (https://github.com/stipub/stixfonts), with Reserved Font Name "TM Math". STIX Fonts™ is a trademark of The Institute of Electrical and Electronics Engineers, Inc.',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/stixtwomath/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
