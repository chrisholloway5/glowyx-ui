import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-fira-sans",
  title: "Fira Sans",
  description: "A humanist sans first drawn for Mozilla's phones, legible on weak screens.",
  category: "typography",
  keywords: ["mozilla", "firefox", "humanist sans", "greek", "cyrillic"],
  font: {
    family: "Fira Sans",
    import: "Fira_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/fira-sans",
    weights: ["400", "500", "600", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Fira+Sans",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Cyrillic", "Greek", "Vietnamese"],
    italic: true,
    latinKb: 25,
    suits: "apps for many devices, slides and wayfinding",
    goesWith: [
      {
        font: "font-fira-code",
        for: "code",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright: "Copyright (c) 2012-2015, The Mozilla Foundation and Telefonica S.A.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/firasans/OFL.txt",
  },
} as const satisfies Item;
