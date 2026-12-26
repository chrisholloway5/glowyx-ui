import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-host-grotesk",
  title: "Host Grotesk",
  description: "A sans whose words keep their width when they turn bold.",
  category: "typography",
  keywords: ["uniwidth", "interface", "no layout shift", "tabs"],
  font: {
    family: "Host Grotesk",
    import: "Host_Grotesk",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/host-grotesk",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Host+Grotesk",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 300,
        max: 800,
        default: 400,
      },
    ],
    italic: true,
    latinKb: 20,
    suits: "tabs, menus and tables that turn bold when chosen",
    goesWith: [
      {
        font: "font-geist-mono",
        for: "code",
      },
      {
        font: "font-newsreader",
        for: "reading",
      },
    ],
    copyright:
      "Copyright 2023 The Host Grotesk Project Authors (https://github.com/Element-Type/HostGrotesk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/hostgrotesk/OFL.txt",
  },
} as const satisfies Item;
