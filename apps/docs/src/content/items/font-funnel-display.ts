import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-funnel-display",
  title: "Funnel Display",
  description: "Funnel Sans with parts of its stems shifted aside, for restless headlines.",
  category: "typography",
  keywords: ["data", "shifted", "startup", "launch"],
  font: {
    family: "Funnel Display",
    import: "Funnel_Display",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/funnel-display",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Funnel+Display",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    latinKb: 17,
    suits: "product launches and headings over Funnel Sans",
    goesWith: [
      {
        font: "font-funnel-sans",
        for: "text",
      },
      {
        font: "font-geist-mono",
        for: "figures",
      },
    ],
    copyright: "Copyright 2024 The Funnel Project Authors (https://github.com/Dicotype/Funnel)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/funneldisplay/OFL.txt",
  },
} as const satisfies Item;
