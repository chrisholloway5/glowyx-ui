import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-assistant",
  title: "Assistant",
  description: "A light, plain Hebrew sans beside the Latin of Source Sans.",
  category: "typography",
  keywords: ["hebrew font", "source sans", "body text", "form", "rtl"],
  font: {
    family: "Assistant",
    import: "Assistant",
    variable: "--font-hebrew",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: '[lang|="he"], [lang|="he"] :is(h1, h2, h3, h4, h5, h6)',
    dependency: "@fontsource-variable/assistant",
    subsets: ["hebrew", "latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Assistant",
  },
  about: {
    class: "sans",
    scripts: ["Hebrew", "Latin"],
    languages: ["he"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 21,
    suits: "Hebrew forms, services and long pages",
    goesWith: [
      {
        font: "font-source-sans-3",
        for: "Latin letters",
      },
      {
        font: "font-frank-ruhl-libre",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2020 The Assistant Project Authors (https://github.com/hafontia/Assistant). Copyright 2010 The Source Sans Pro Authors (https://github.com/adobe-fonts/source-sans-pro), with Reserved Font Name 'Source'. Source is a trademark of Adobe Systems Incorporated in the United States and/or other countries.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/assistant/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
