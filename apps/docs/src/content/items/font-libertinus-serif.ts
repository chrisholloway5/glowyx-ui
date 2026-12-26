import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-libertinus-serif",
  title: "Libertinus Serif",
  description: "The heir of Linux Libertine, for papers that would else be set in Times.",
  category: "typography",
  keywords: ["linux libertine", "wikipedia", "thesis", "latex", "times alternative"],
  font: {
    family: "Libertinus Serif",
    import: "Libertinus_Serif",
    variable: "--font-serif",
    fallback: "ui-serif, Georgia, serif",
    dependency: "@fontsource/libertinus-serif",
    weights: ["400", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Libertinus+Serif",
  },
  about: {
    class: "serif",
    scripts: ["Latin", "Cyrillic", "Greek", "Hebrew", "Vietnamese"],
    italic: true,
    latinKb: 23,
    suits: "theses, papers and encyclopedias",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "headings",
      },
      {
        font: "font-stix-two-math",
        for: "formulas",
      },
    ],
    copyright:
      "Copyright 2025 The Libertinus Keyboard Project Authors (https://github.com/googlefonts/libertinus) Copyright 2025 The Libertinus Math Project Authors (https://github.com/googlefonts/libertinus) Copyright 2025 The Libertinus Mono Project Authors (https://github.com/googlefonts/libertinus) Copyright 2025 The Libertinus Sans Project Authors (https://github.com/googlefonts/libertinus) Copyright 2025 The Libertinus Serif Project Authors (https://github.com/googlefonts/libertinus) Copyright 2025 The Libertinus Serif Display Project Authors (https://github.com/googlefonts/libertinus) Copyright 2025 The Libertinus Serif Initials Project Authors (https://github.com/googlefonts/libertinus)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/libertinusserif/OFL.txt",
  },
} as const satisfies Item;
