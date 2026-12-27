import type { Item } from "../item.ts";
import { oneWeight } from "../shared/fonts.ts";

export default {
  kind: "font",
  id: "font-pairing-deco",
  title: "Deco Pairing",
  description: "Hairline Art Deco titles over a sans that looks back to the 1920s as well.",
  category: "typography",
  keywords: ["art deco", "1920s", "hotel", "cocktail"],
  needs: ["font-josefin-sans", "font-dm-mono"],
  notes: [
    {
      id: "fonts",
      title: "Its fonts",
      text: "Poiret One is for headings, Josefin Sans for text, DM Mono for code. It suits hotels, cocktails and jewellery.",
    },
    oneWeight,
  ],
  font: {
    family: "Poiret One",
    import: "Poiret_One",
    variable: "--font-heading",
    fallback: "ui-sans-serif, system-ui, sans-serif",
    selector: "h1, h2, h3, h4, h5, h6",
    dependency: "@fontsource/poiret-one",
    weights: ["400"],
    subsets: ["latin"],
    licence: "OFL-1.1",
    source: "https://fonts.google.com/specimen/Poiret+One",
  },
  pairing: {
    heading: "font-poiret-one",
    body: "font-josefin-sans",
    mono: "font-dm-mono",
  },
} as const satisfies Item;
