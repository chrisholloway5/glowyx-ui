import type { Item } from "../item.ts";
import { oneWeight, stillThere } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-flow-circular",
  title: "Flow Circular",
  description: "Every word becomes a rounded bar, for sketches of a page without its text.",
  category: "typography",
  keywords: ["placeholder", "wireframe", "skeleton", "mockup", "one weight"],
  notes: [stillThere, oneWeight],
  font: {
    family: "Flow Circular",
    import: "Flow_Circular",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/flow-circular",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Flow+Circular",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Cyrillic", "Vietnamese"],
    latinKb: 3,
    suits: "wireframes, sketches and loading states",
    goesWith: [
      {
        font: "font-inter",
        for: "the real text",
      },
      {
        font: "font-work-sans",
        for: "headings",
      },
    ],
    copyright: "Copyright 2020 The Flow Project Authors (https://github.com/HYPD/flow-typeface)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/flowcircular/OFL.txt",
  },
} as const satisfies Item;
