import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-titillium-web",
  title: "Titillium Web",
  description: "A squared, technical sans that students in Urbino drew as a course project.",
  category: "typography",
  keywords: ["urbino", "technical", "italian", "sport"],
  font: {
    family: "Titillium Web",
    import: "Titillium_Web",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/titillium-web",
    weights: ["400", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Titillium+Web",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    italic: true,
    latinKb: 12,
    suits: "racing, engineering and headings with figures",
    goesWith: [
      {
        font: "font-open-sans",
        for: "text",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright:
      "Copyright (c) 2009-2011 by Accademia di Belle Arti di Urbino and students of MA course of Visual design. Some rights reserved.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/titilliumweb/OFL.txt",
  },
} as const satisfies Item;
