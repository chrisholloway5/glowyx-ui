import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-saira-stencil",
  title: "Saira Stencil",
  description: "Saira with cuts in expected and odd places, from narrow to wide.",
  category: "typography",
  keywords: ["stencil", "sport", "technical", "poster"],
  font: {
    family: "Saira Stencil",
    import: "Saira_Stencil",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/saira-stencil",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Saira+Stencil",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wdth",
        min: 50,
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
    latinKb: 36,
    suits: "sport, machines and wide technical titles",
    goesWith: [
      {
        font: "font-saira",
        for: "text",
      },
      {
        font: "font-roboto-mono",
        for: "labels",
      },
    ],
    copyright: "Copyright 2020 The Saira Project Authors (https://github.com/Omnibus-Type/Saira)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/sairastencil/OFL.txt",
  },
} as const satisfies Item;
