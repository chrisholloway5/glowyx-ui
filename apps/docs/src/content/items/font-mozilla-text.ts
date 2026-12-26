import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-mozilla-text",
  title: "Mozilla Text",
  description: "Mozilla's text sans, whose letters take the same room in every weight.",
  category: "typography",
  keywords: ["mozilla", "firefox", "uniwidth", "browser"],
  font: {
    family: "Mozilla Text",
    import: "Mozilla_Text",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource-variable/mozilla-text",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Mozilla+Text",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 200,
        max: 700,
        default: 400,
      },
    ],
    latinKb: 22,
    suits: "documentation, settings and web projects",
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
    copyright:
      "Copyright 2025 The Mozilla Text Project Authors (https://github.com/mozilla/mozilla-text-type)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/mozillatext/OFL.txt",
  },
} as const satisfies Item;
