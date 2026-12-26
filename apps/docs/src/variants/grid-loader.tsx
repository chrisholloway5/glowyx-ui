import { GridLoader } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type gridLoader from "../content/items/grid-loader.ts";

export default function GridLoaderVariant(props: CombinationOf<typeof gridLoader>) {
  return <GridLoader decorative {...props} />;
}
