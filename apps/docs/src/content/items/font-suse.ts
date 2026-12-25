import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-suse",
  title: "SUSE",
  description: "A sans with a hint of code: its I, l and J carry small bars.",
  category: "typography",
  keywords: ["suse", "linux", "open source", "technology"],
  font: {
    family: "SUSE",
    import: "SUSE",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/suse",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/SUSE",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Vietnamese"],
    axes: [
      {
        tag: "wght",
        min: 100,
        max: 900,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 47,
    suits: "open-source projects and technical products",
    goesWith: [
      {
        font: "font-geist-mono",
        for: "code",
      },
      {
        font: "font-source-serif-4",
        for: "reading",
      },
    ],
    copyright: "Copyright 2025 The SUSE Project Authors (https://github.com/SUSE/suse-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/suse/OFL.txt",
  },
} as const satisfies Item;
