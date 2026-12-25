import type { Item } from "../item.ts";

export default {
  kind: "font",
  id: "font-gabarito",
  title: "Gabarito",
  description: "A cheerful geometric sans made for a Brazilian exam-training site.",
  category: "typography",
  keywords: ["brazilian", "learning", "education", "friendly"],
  font: {
    family: "Gabarito",
    import: "Gabarito",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource-variable/gabarito",
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Gabarito",
  },
  about: {
    class: "sans",
    scripts: ["Latin"],
    axes: [
      {
        tag: "wght",
        min: 400,
        max: 900,
        default: 400,
      },
    ],
    latinKb: 33,
    suits: "learning, quizzes and children's apps",
    goesWith: [
      {
        font: "font-nunito-sans",
        for: "text",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Gabarito Project Authors (https://github.com/naipefoundry/gabarito)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/gabarito/OFL.txt",
  },
} as const satisfies Item;
