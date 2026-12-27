import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-asap",
  title: "Asap",
  description: "A sans with softened corners that keeps the same line length in every weight.",
  category: "typography",
  keywords: ["rounded corners", "uniwidth", "forms", "buttons"],
  font: {
    family: "Asap",
    import: "Asap",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/asap",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Asap",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 75,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 45,
    suits: "forms, buttons and lists that change their weight",
    goesWith: [
      {
        font: "font-bitter",
        for: "reading",
      },
      {
        font: "font-roboto-mono",
        for: "code",
      },
    ],
    copyright: "Copyright 2018 The Asap Project Authors (https://github.com/Omnibus-Type/Asap)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/asap/OFL.txt",
  },
} as const satisfies Item;
