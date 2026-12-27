import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-cantarell",
  title: "Cantarell",
  description: "A wide humanist sans that long served as the face of the GNOME desktop.",
  category: "typography",
  keywords: ["gnome", "linux", "desktop", "humanist sans"],
  font: {
    family: "Cantarell",
    import: "Cantarell",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/cantarell",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Cantarell",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    italic: true,
    latinKb: 10,
    suits: "Linux projects and settings",
    goesWith: [
      {
        font: "font-source-code-pro",
        for: "code",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2009 The Cantarell Project Authors (https://github.com/davelab6/cantarell)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/cantarell/OFL.txt",
  },
} as const satisfies Item;
