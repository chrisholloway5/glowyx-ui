import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-comfortaa",
  title: "Comfortaa",
  description: "Round, thin-lined geometric letters, for logos and large friendly words.",
  category: "typography",
  keywords: ["rounded", "geometric", "logo", "greek", "cyrillic"],
  font: {
    family: "Comfortaa",
    import: "Comfortaa",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/comfortaa",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Comfortaa",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 30,
    suits: "logos, apps for families and large short words",
    goesWith: [
      {
        font: "font-nunito",
        for: "text",
      },
      {
        font: "font-varela-round",
        for: "text",
      },
    ],
    copyright:
      'Copyright 2011 The Comfortaa Project Authors (https://github.com/alexeiva/comfortaa), with Reserved Font Name "Comfortaa".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/comfortaa/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
