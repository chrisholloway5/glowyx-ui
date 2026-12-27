import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-inconsolata",
  title: "Inconsolata",
  description: "A slim, clear code font that sets from half to double its normal width.",
  category: "typography",
  keywords: ["code font", "programming", "consolas alternative", "narrow"],
  font: {
    family: "Inconsolata",
    import: "Inconsolata",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/inconsolata",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Inconsolata",
  },
  about: {
    class: "mono",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 50,
        max: 200,
        default: 100,
      },
      {
        tag: "wght",
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 33,
    suits: "code listings, terminals and narrow columns",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright: "Copyright 2006 The Inconsolata Project Authors",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/inconsolata/OFL.txt",
  },
} as const satisfies Item;
