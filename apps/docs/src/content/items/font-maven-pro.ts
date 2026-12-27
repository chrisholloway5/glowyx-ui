import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-maven-pro",
  title: "Maven Pro",
  description: "A sans with softly bent strokes and generous space between its letters.",
  category: "typography",
  keywords: ["curved", "friendly", "startup", "app"],
  font: {
    family: "Maven Pro",
    import: "Maven_Pro",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/maven-pro",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Maven+Pro",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 19,
    suits: "small products, events and short texts",
    goesWith: [
      {
        font: "font-lora",
        for: "reading",
      },
      {
        font: "font-source-code-pro",
        for: "code",
      },
    ],
    copyright:
      'Copyright 2011 The Maven Pro Project Authors (https://github.com/m4rc1e/mavenproFont), with Reserved Font Name "Maven Pro".',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mavenpro/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
