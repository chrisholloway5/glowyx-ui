import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-round-japanese",
  title: "Round Japanese Pairing",
  description: "Round ends in both alphabets: Nunito for Latin, Zen Maru Gothic for Japanese.",
  category: "typography",
  keywords: ["japanese", "maru gothic", "rounded", "children"],
  needs: ["font-nunito", "font-zen-maru-gothic", "font-m-plus-1-code"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Nunito is for headings and text, Zen Maru Gothic for Japanese, M PLUS 1 Code for code. It suits children, clinics and cafés in Japanese.",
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
    mono: "font-m-plus-1-code",
    script: "font-zen-maru-gothic",
  },
} as const satisfies Item;
