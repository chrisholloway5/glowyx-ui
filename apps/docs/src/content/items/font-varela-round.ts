import type { Item } from "../item.ts";
import { noBold } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-varela-round",
  title: "Varela Round",
  description: "A round-ended sans in one weight, for soft labels and friendly headings.",
  category: "typography",
  keywords: ["rounded", "soft", "one weight", "hebrew"],
  notes: [noBold],
  font: {
    family: "Varela Round",
    import: "Varela_Round",
    variable: "--font-sans",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    dependency: "@fontsource/varela-round",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Varela+Round",
  },
  about: {
    class: "sans",
    scripts: ["Latin", "Hebrew", "Vietnamese"],
    latinKb: 22,
    suits: "children, home and health",
    goesWith: [
      {
        font: "font-nunito",
        for: "longer texts",
      },
      {
        font: "font-open-sans",
        for: "text",
      },
    ],
    copyright:
      "Copyright 2023 The Varela Round Project Authors (https://github.com/alefalefalef/Varela-Round-Hebrew/), with Reserved Font Names 'Varela' and ‘Varela Round’.",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/varelaround/OFL.txt",
    reservedName: true,
  },
} as const satisfies Item;
