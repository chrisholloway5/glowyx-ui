/** Four typefaces as unlike each other as the site has them. For server files. */
import type { FontFacts } from "../../content/item.ts";
import { fontFiles } from "../../generated/font-files";
import { items } from "../../lists/items.ts";
import { stackOf } from "../fonts/family.ts";
import type { Typeface } from "./your-words";

const sorts: Readonly<Record<FontFacts["class"], string>> = {
  sans: "Sans serif",
  serif: "Serif",
  slab: "Slab serif",
  mono: "Monospaced",
  display: "Display",
  handwriting: "Handwriting",
};

const chosen = [
  { id: "font-fraunces", weight: 600, scale: 1 },
  { id: "font-unbounded", weight: 500, scale: 0.78 },
  { id: "font-caveat", weight: 600, scale: 1.3 },
  { id: "font-doto", weight: 900, scale: 1.05 },
];

export const typefaces: readonly Typeface[] = chosen.map((look) => {
  const item = items.find(({ id }) => id === look.id);
  if (item?.kind !== "font" || !item.about) throw new Error(`No font is called "${look.id}"`);
  return {
    ...look,
    title: item.title,
    sort: sorts[item.about.class],
    stack: stackOf(item.font),
    signs: fontFiles[item.id]?.signs ?? "",
  };
});
