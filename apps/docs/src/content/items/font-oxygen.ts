import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-oxygen",
  title: "Oxygen",
  description: "A light-stroked sans made for the KDE desktop and its small labels.",
  category: "typography",
  keywords: ["kde", "linux", "desktop", "interface"],
  font: {
    family: "Oxygen",
    import: "Oxygen",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/oxygen",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Oxygen",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    latinKb: 16,
    suits: "Linux projects, tools and panels",
    goesWith: [
      {
        font: "font-fira-code",
        for: "code",
      },
      {
        font: "font-merriweather",
        for: "reading",
      },
    ],
    copyright:
      "Copyright (c) 2012, vernon adams (vern@newtypography.co.uk), with Reserved Font Names 'Oxygen'",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/oxygen/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
