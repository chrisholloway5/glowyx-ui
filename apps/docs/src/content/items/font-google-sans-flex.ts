import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-google-sans-flex",
  title: "Google Sans Flex",
  description: "Google's sans, with axes for width, slant, roundness and size.",
  category: "typography",
  keywords: ["google sans", "product sans", "variable font", "animation"],
  font: {
    family: "Google Sans Flex",
    import: "Google_Sans_Flex",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/google-sans-flex",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Google+Sans+Flex",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cherokee", "Vietnamese"],
    axes: [
      {
        tag: "ROND",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "opsz",
        min: 1,
        max: 144,
        default: 18,
      },
      {
        tag: "slnt",
        min: -10,
        max: 0,
        default: 0,
      },
      {
        tag: "wdth",
        min: 25,
        max: 151,
        default: 100,
      },
      {
        tag: "wght",
        min: 1,
        max: 1000,
        default: 400,
      },
    ],
    axesCss: "full.css",
    latinKb: 50,
    suits: "expressive interfaces, moving type and headings",
    goesWith: [
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright:
      "Copyright 2015 The Google Sans Flex Authors (https://github.com/googlefonts/googlesans-flex)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/googlesansflex/OFL.txt",
  },
} as const satisfies Item;
