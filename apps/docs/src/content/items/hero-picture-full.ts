import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "hero-picture-full",
  category: "website-templates",
  family: "heroes-picture",
  title: "Full Picture Hero",
  description: "A picture over the whole width, with words at its foot that can be read on any.",
  keywords: [
    "hero",
    "full bleed image",
    "background image",
    "cover photo",
    "text over image",
    "restaurant",
    "travel",
    "charity",
  ],
  makeItYours: [
    {
      text: "The words stand in `hero-picture-full-data.tsx`, and each is a prop as well. Whatever is `null` leaves no gap.",
    },
    {
      text: "Give `picture` an `<img>` or a `<picture>`: it is cut to the section by itself. Take a file about 2,400 px wide, and never load it lazily, as it is the first thing people see. What matters in it belongs in the upper half or on the side without words. `object-position` in its `style` says which part stays on a phone.",
      code: 'export const picture = (\n  <img\n    src="/pictures/quay.webp"\n    alt="Boats at the old quay, the marsh behind them"\n    width={2400}\n    height={1500}\n    fetchPriority="high"\n    style={{ objectPosition: "70% 50%" }}\n  />\n);',
    },
    {
      text: '`tone="dark"` puts dark words on a light shade, for a bright picture. Both can be read on pure white and on pure black, so the picture may change every week. `align` moves the words, and the shade with them.',
    },
    {
      text: '`underHeader` makes it as high as the window and keeps the bar\'s room free, for Site Header over a Picture. `look="inset"` draws it as a field with corners inside the page.',
    },
    {
      text: "For a lower one, give it a height of your own: it is still as high as its words need.",
      code: '<HeroPictureFull className="min-h-[60svh]" />',
    },
  ],
  accessibility:
    "The section is a region with the title as its name. The title is the page's h1, or an h2 with `headingLevel={2}`. The picture is a real image with an `alt` that tells what is seen; leave it empty if the picture only sets a mood. The words have 4.5:1 or more on any picture, and before it has come. In forced colours they stand on a plain ground.",
} as const satisfies Item;
