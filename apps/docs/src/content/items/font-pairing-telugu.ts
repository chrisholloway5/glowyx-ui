import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-telugu",
  title: "Telugu Pairing",
  description: "Nunito with Mandali, a news face whose Latin letters came from Nunito.",
  category: "typography",
  keywords: ["telugu", "news", "learning", "rounded"],
  needs: ["font-nunito", "font-mandali", "font-fira-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Nunito is for headings and text, Mandali for Telugu, Fira Code for code. It suits news, learning and family sites in Telugu.",
    },
  ],
  font: {
    family: "Nunito",
    import: "Nunito",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/nunito",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Nunito",
  },
  pairing: {
    heading: "font-nunito",
    body: "font-nunito",
    mono: "font-fira-code",
    script: "font-mandali",
  },
} as const satisfies Item;
