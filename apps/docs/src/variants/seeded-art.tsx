import { SeededArt } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/seeded-art.ts";

const sizes = { square: "w-28", wide: "w-48", tall: "w-24" };

export default function SeededArtVariant(props: CombinationOf<typeof item>) {
  return (
    <SeededArt seed="Sunday market" {...props} className={`${sizes[props.ratio]} rounded-lg`} />
  );
}
