import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-public-sans",
  title: "Public Sans",
  description: "A strong, neutral sans made by the US government for its own websites.",
  category: "typography",
  keywords: ["uswds", "government", "public service", "forms"],
  font: {
    family: "Public Sans",
    import: "Public_Sans",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/public-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Public+Sans",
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
    latinKb: 27,
    suits: "forms, services and long instructions",
    goesWith: [
      {
        font: "font-zilla-slab",
        for: "headings",
      },
    ],
    copyright:
      "Copyright 2015 The Public Sans Project Authors (https://github.com/uswds/public-sans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/publicsans/OFL.txt",
  },
} as const satisfies Item;
