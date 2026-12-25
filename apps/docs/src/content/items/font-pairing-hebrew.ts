import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-hebrew",
  title: "Hebrew Pairing",
  description: "Source Sans with Assistant, the Hebrew that was drawn around it.",
  category: "typography",
  keywords: ["hebrew", "israel", "form", "rtl"],
  needs: ["font-source-sans-3", "font-assistant", "font-source-code-pro"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Source Sans 3 is for headings and text, Assistant for Hebrew, Source Code Pro for code. It suits forms, services and shops in Hebrew.",
    },
  ],
  font: {
    family: "Source Sans 3",
    import: "Source_Sans_3",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/source-sans-3",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Source+Sans+3",
  },
  pairing: {
    heading: "font-source-sans-3",
    body: "font-source-sans-3",
    mono: "font-source-code-pro",
    script: "font-assistant",
  },
} as const satisfies Item;
