import { ShopPicture, sampleProducts } from "glowyx-ui";
import { CloudRainIcon, FoldVerticalIcon, WrenchIcon } from "lucide-react";
import type { ReactNode } from "react";

/** One thing to know. Leave out what you don't know: a dash tells people nothing. */
export interface ProductFact {
  label: string;
  /** Words, or a measure in both systems, between which people switch. */
  value: ReactNode | { metric: string; imperial: string };
  /** Only for these kinds: `{ Size: "L" }`. It takes the place of the one with the same label for all. */
  when?: Readonly<Record<string, string>> | undefined;
}

export interface ProductFactGroup {
  title: string;
  facts: readonly ProductFact[];
}

export interface ProductDownload {
  /** With its ending, which tells the kind. */
  name: string;
  href: string;
  bytes?: number | undefined;
}

const [coat] = sampleProducts;

/** What people read, by the names of the props. */
export const text = {
  title: "About the rain coat",
};

/** The first paragraph stands above the picture. A long story folds after some lines on a phone. */
export const story: readonly ReactNode[] = [
  "The Marlowick rain coat began as a repair. A customer sent us an old one with worn cuffs, and we liked its cut so much that we asked to keep the pattern. It is long enough to sit down in on a wet bench, and wide enough for a thick jumper.",
  "The outside is woven tightly from cotton and then coated without wax, so it doesn't leave marks on a car seat. After about ten washes the coating gets tired. A bottle of it costs less than a lunch, and you put it on at home with a sponge.",
  "Each coat is sewn from start to end by one person, who signs the label inside the left pocket.",
];

export const picture: ReactNode = (
  <ShopPicture
    picture={{
      ...{ good: "coat", view: "in-use", color: "oklch(0.5 0.075 135)" },
      alt: "The coat on a hook in the hall",
    }}
  />
);

/** Two or three. Each says one thing that people would ask in a shop. */
export const highlights: readonly { icon: ReactNode; title: string; text: string }[] = [
  {
    icon: <CloudRainIcon />,
    title: "Three hours of rain",
    text: "Then the shoulders let some through. For a day in the hills take a hard shell.",
  },
  {
    icon: <FoldVerticalIcon />,
    title: "Folds into its pocket",
    text: "It is as large as a book then, and fits into most bags.",
  },
  {
    icon: <WrenchIcon />,
    title: "Mended for five years",
    text: "Send it in, and it comes back whole. You pay the postage one way.",
  },
];

export const groups: readonly ProductFactGroup[] = [
  {
    title: "Measures",
    facts: [
      { label: "Length", value: { metric: "104 cm", imperial: "41 in" } },
      {
        label: "Length",
        value: { metric: "107 cm", imperial: "42 in" },
        when: { Size: "L" },
      },
      { label: "Sleeve", value: { metric: "63 cm", imperial: "25 in" } },
      { label: "Sleeve", value: { metric: "65 cm", imperial: "26 in" }, when: { Size: "L" } },
      { label: "Weight", value: { metric: "780 g", imperial: "1 lb 12 oz" } },
      { label: "Weight", value: { metric: "830 g", imperial: "1 lb 13 oz" }, when: { Size: "L" } },
      { label: "Folded", value: { metric: "26 by 18 cm", imperial: "10 by 7 in" } },
      { label: "Fit", value: "Roomy, for a jumper underneath" },
    ],
  },
  {
    title: "Material",
    facts: [
      { label: "Outside", value: "Cotton with a coating free of wax" },
      { label: "Lining", value: "Recycled polyester" },
      { label: "Buttons", value: "Metal, two spare ones inside" },
      { label: "Seams", value: "Taped by hand" },
    ],
  },
  {
    title: "Origin",
    facts: [
      { label: "Sewn in", value: "Guimarães, Portugal" },
      { label: "Article", value: "MW-1042-RC" },
    ],
  },
];

/** One line for each sign on the label, in words. */
export const care: readonly string[] = coat?.care ?? [];

export const downloads: readonly ProductDownload[] = [
  { name: "Coating it again.pdf", href: "/files/coating-it-again.pdf", bytes: 1_240_000 },
];

/** What is chosen on the page, such as `{ Size: "L" }`, for facts that depend on it. */
export const chosen: Readonly<Record<string, string>> = {};

/** What measures begin with. People can switch. */
export const units: "metric" | "imperial" = "metric";

export const locale = "en-IE";

export const labels = {
  units: "Units",
  metric: "cm, g",
  imperial: "in, lb",
  care: "Care",
  downloads: "To download",
  /** Beside a fact that is another one for what was chosen. */
  only: (chosen: readonly string[]) => `for ${chosen.join(", ")}`,
  /** On a phone, under the first lines of each part. */
  more: "Show all",
  less: "Show less",
};
