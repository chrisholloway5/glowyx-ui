import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-balsamiq-sans",
  title: "Balsamiq Sans",
  description: "The lettering of a wireframe tool: rough enough to look unfinished.",
  category: "typography",
  keywords: ["wireframe", "mockup", "sketch", "cyrillic", "prototype"],
  font: {
    family: "Balsamiq Sans",
    import: "Balsamiq_Sans",
    variable: "--font-heading",
    fallback: "cursive",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/balsamiq-sans",
    weights: ["400", "700"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Balsamiq+Sans",
  },
  about: {
    class: "handwriting",
    scripts: ["Latin", "Cyrillic"],
    italic: true,
    latinKb: 31,
    suits: "wireframes, prototypes and whiteboards",
    goesWith: [
      {
        font: "font-inter",
        for: "the finished text",
      },
      {
        font: "font-work-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2011 The Balsamiq Sans Project Authors (https://github.com/balsamiq/balsamiqsans)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/balsamiqsans/OFL.txt",
  },
} as const satisfies Item;
