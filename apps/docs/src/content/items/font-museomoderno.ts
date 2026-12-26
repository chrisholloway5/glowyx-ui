import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-museomoderno",
  title: "MuseoModerno",
  description: "The Buenos Aires museum of modern art's face, with looping G and J.",
  category: "typography",
  keywords: ["museum", "art", "argentina", "geometric", "loops"],
  font: {
    family: "MuseoModerno",
    import: "MuseoModerno",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/museomoderno",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/MuseoModerno",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 31,
    suits: "museums, design events and logos",
    goesWith: [
      {
        font: "font-work-sans",
        for: "text",
      },
      {
        font: "font-karla",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2020 The MuseoModerno Project Authors (https://github.com/Omnibus-Type/MuseoModerno)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/museomoderno/OFL.txt",
  },
} as const satisfies Item;
