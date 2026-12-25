import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-google-sans-code",
  title: "Google Sans Code",
  description: "Google's code font, round like its sans, with braces that stand clearly apart.",
  category: "typography",
  keywords: ["google", "code font", "programming", "brackets"],
  font: {
    family: "Google Sans Code",
    import: "Google_Sans_Code",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/google-sans-code",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Google+Sans+Code",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Adlam", "Canadian syllabics", "Cherokee", "Syriac", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 33,
    suits: "code blocks, editors and assistants",
    goesWith: [
      {
        font: "font-google-sans-flex",
        for: "the interface",
      },
      {
        font: "font-roboto",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2025 The Google Sans Code Project Authors (github.com/googlefonts/googlesans-code)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/googlesanscode/OFL.txt",
  },
} as const satisfies Item;
