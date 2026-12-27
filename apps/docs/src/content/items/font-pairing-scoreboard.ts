import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-scoreboard",
  title: "Scoreboard Pairing",
  description: "Tall, square Teko for the score, and Barlow from the road signs for the rest.",
  category: "typography",
  keywords: ["sport", "results", "timetable", "condensed"],
  needs: ["font-barlow", "font-share-tech-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Teko is for headings, Barlow for text, Share Tech Mono for code. It suits sport, results and timetables.",
    },
  ],
  font: {
    family: "Teko",
    import: "Teko",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/teko",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Teko",
  },
  pairing: {
    heading: "font-teko",
    body: "font-barlow",
    mono: "font-share-tech-mono",
  },
} as const satisfies Item;
