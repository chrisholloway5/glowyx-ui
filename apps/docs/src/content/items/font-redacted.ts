import type { Item } from "../item.ts";
import { oneWeight, stillThere } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-redacted",
  title: "Redacted",
  description: "Every word becomes a solid block, for the look of a censored file.",
  category: "typography",
  keywords: ["placeholder", "wireframe", "censored", "blocks", "one weight"],
  notes: [stillThere, oneWeight],
  font: {
    family: "Redacted",
    import: "Redacted",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/redacted",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Redacted",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 3,
    suits: "wireframes, posters and props for games",
    goesWith: [
      {
        font: "font-courier-prime",
        for: "text",
      },
      {
        font: "font-inter",
        for: "the real text",
      },
    ],
    copyright:
      "Copyright 2013 The Redacted Project Authors (https://github.com/christiannaths/redacted-font)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/redacted/OFL.txt",
  },
} as const satisfies Item;
