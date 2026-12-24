import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mona-sans",
  title: "Mona Sans",
  description: "GitHub's sans, which stretches from narrow to wide for confident headlines.",
  category: "typography",
  keywords: ["github", "wide", "variable width", "product launch"],
  font: {
    family: "Mona Sans",
    import: "Mona_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/mona-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mona+Sans",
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
        min: 200,
        max: 900,
        default: 400,
      },
    ],
    axesCss: "wdth.css",
    italic: true,
    latinKb: 40,
    suits: "product launches and wide headlines",
    goesWith: [
      {
        font: "font-jetbrains-mono",
        for: "code",
      },
    ],
    copyright:
      'Copyright 2022 The Mona Sans Project Authors (https://github.com/github/mona-sans), with Reserved Font Name "Mona"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/monasans/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
