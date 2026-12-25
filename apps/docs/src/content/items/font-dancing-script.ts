import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-dancing-script",
  title: "Dancing Script",
  description: "A lively script with letters that bounce, for invitations and small shops.",
  category: "typography",
  keywords: ["cursive", "handwritten", "invitation", "calligraphy"],
  font: {
    family: "Dancing Script",
    import: "Dancing_Script",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/dancing-script",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Dancing+Script",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 43,
    suits: "invitations, names and small shops",
    goesWith: [
      {
        font: "font-lora",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2016 The Dancing Script Project Authors (https://github.com/googlefonts/DancingScript), with Reserved Font Name 'Dancing Script'.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/dancingscript/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
