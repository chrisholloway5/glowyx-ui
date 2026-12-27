import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-korean",
  title: "Korean Pairing",
  description: "Two neutral faces, Inter and Gothic A1, and code that keeps Hangul in columns.",
  category: "typography",
  keywords: ["korean", "hangul", "dashboard", "app"],
  needs: ["font-inter", "font-gothic-a1", "font-nanum-gothic-coding"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Inter is for headings and text, Gothic A1 for Korean, Nanum Gothic Coding for code. It suits apps and dashboards in Korean.",
    },
  ],
  font: {
    family: "Inter",
    import: "Inter",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/inter",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Inter",
  },
  pairing: {
    heading: "font-inter",
    body: "font-inter",
    mono: "font-nanum-gothic-coding",
    script: "font-gothic-a1",
  },
} as const satisfies Item;
