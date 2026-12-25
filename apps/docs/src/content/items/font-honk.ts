import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-honk",
  title: "Honk",
  description: "The painted letters of Indian trucks, with their colours in the font.",
  category: "typography",
  keywords: ["color font", "truck art", "indian", "loud", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Honk",
    import: "Honk",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/honk",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Honk",
  },
  about: {
    class: "display",
    scripts: ["Latin", "Vietnamese"],
    latinKb: 26,
    suits: "street food, festivals and loud banners",
    goesWith: [
      {
        font: "font-poppins",
        for: "text",
      },
      {
        font: "font-mukta",
        for: "Hindi letters",
      },
    ],
    copyright: "Copyright 2023 The Honk Project Authors (https://github.com/EkType/Honk)",
    licenceText: "https://github.com/google/fonts/blob/main/ofl/honk/OFL.txt",
  },
} as const satisfies Item;
