import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-rubik",
  title: "Rubik",
  description: "A sans with slightly rounded corners, for games and sites in Hebrew.",
  category: "typography",
  keywords: ["rounded corners", "hebrew", "game", "cyrillic"],
  font: {
    family: "Rubik",
    import: "Rubik",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/rubik",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Rubik",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Arabic", "Cyrillic", "Hebrew"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 35,
    suits: "games and sites in Hebrew or Cyrillic",
    goesWith: [
      {
        font: "font-open-sans",
        for: "long texts",
      },
      {
        font: "font-fira-code",
        for: "code",
      },
    ],
    copyright: "Copyright 2015 The Rubik Project Authors (https://github.com/googlefonts/rubik)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/rubik/OFL.txt",
  },
} as const satisfies Item;
