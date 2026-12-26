import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-kode-mono",
  title: "Kode Mono",
  description: "An angular code font whose corners can be rounded along an axis.",
  category: "typography",
  keywords: ["code font", "angular", "terminal", "hacker"],
  font: {
    family: "Kode Mono",
    import: "Kode_Mono",
    variable: "--font-mono",
    fallback: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    selector: "code, kbd, pre, samp",
    dependency: "@fontsource-variable/kode-mono",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Kode+Mono",
  },
  about: {
    class: "mono",
    scripts: ["Latin"],
    axes: [
      {
        tag: "ROND",
        min: 0,
        max: 100,
        default: 0,
      },
      {
        tag: "wdth",
        min: 75,
        max: 125,
        default: 100,
      },
      {
        tag: "wght",
        min: 400,
        max: 700,
        default: 400,
      },
    ],
    axesCss: "full.css",
    latinKb: 20,
    suits: "code, game interfaces and labels",
    goesWith: [
      {
        font: "font-space-grotesk",
        for: "text",
      },
      {
        font: "font-orbitron",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2023 The Kode Mono Project Authors (https://github.com/isaozler/kode-mono)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/kodemono/OFL.txt",
  },
} as const satisfies Item;
