import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-pairing-classroom",
  title: "Classroom Pairing",
  description: "A teacher's hand over Andika, whose letters beginners can tell apart.",
  category: "typography",
  keywords: ["school", "first readers", "worksheet", "children"],
  needs: ["font-andika", "font-atkinson-hyperlegible-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Playpen Sans is for headings, Andika for text, Atkinson Hyperlegible Mono for code. It suits primary schools, worksheets and picture books.",
    },
  ],
  font: {
    family: "Playpen Sans",
    import: "Playpen_Sans",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/playpen-sans",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Playpen+Sans",
  },
  pairing: {
    heading: "font-playpen-sans",
    body: "font-andika",
    mono: "font-atkinson-hyperlegible-mono",
  },
} as const satisfies Item;
