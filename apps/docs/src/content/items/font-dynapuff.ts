import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-dynapuff",
  title: "DynaPuff",
  description: "Puffy balloon letters that jump up and down by themselves.",
  category: "typography",
  keywords: ["balloon", "puffy", "party", "sticker"],
  font: {
    family: "DynaPuff",
    import: "DynaPuff",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/dynapuff",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/DynaPuff",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 100,
        default: 100,
      },
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    latinKb: 36,
    suits: "parties, stickers and chat games",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-quicksand",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2021 The DynaPuff Project Authors (https://github.com/googlefonts/dynapuff)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dynapuff/OFL.txt",
  },
} as const satisfies Item;
