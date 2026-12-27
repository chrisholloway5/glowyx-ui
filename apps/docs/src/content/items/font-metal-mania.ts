import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-metal-mania",
  title: "Metal Mania",
  description: "The spiked capitals of heavy-metal record sleeves.",
  category: "typography",
  keywords: ["heavy metal", "rock", "band", "concert", "one weight"],
  notes: [oneWeight],
  font: {
    family: "Metal Mania",
    import: "Metal_Mania",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/metal-mania",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Metal+Mania",
  },
  about: {
    class: "display",
    scripts: ["Latin"],
    latinKb: 76,
    suits: "bands, concerts and guitars",
    goesWith: [
      {
        font: "font-oswald",
        for: "text",
      },
      {
        font: "font-roboto-condensed",
        for: "text",
      },
    ],
    copyright:
      'Copyright (c) 2012 by Open Window (dathanboardman@gmail.com) with Reseved Font Name "Metal Mania"',
    licenceText: "https://github.com/google/fonts/blob/main/ofl/metalmania/OFL.txt",
  },
} as const satisfies Item;
