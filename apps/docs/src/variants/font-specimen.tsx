import { FontGlyphs, FontTester, FontWaterfall, FontWeights, systemFonts } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type fontSpecimen from "../content/items/font-specimen.ts";

const font = systemFonts.bookish;

export default function FontSpecimenVariant({ part, size }: CombinationOf<typeof fontSpecimen>) {
  const look = { font, size, className: "w-80 max-w-full" };
  if (part === "waterfall") return <FontWaterfall {...look} text="Harbour lights" />;
  if (part === "weights") return <FontWeights {...look} text="Harbour lights" />;
  if (part === "glyphs") return <FontGlyphs {...look} sets={["AaBbGgQq&"]} />;
  return <FontTester {...look} defaultValue="Harbour" controls={["size", "align"]} />;
}
