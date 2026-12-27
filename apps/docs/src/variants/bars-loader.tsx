import { BarsLoader } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type barsLoader from "../content/items/bars-loader.ts";

export default function BarsLoaderVariant({ state, ...props }: CombinationOf<typeof barsLoader>) {
  return <BarsLoader decorative {...props} paused={state === "paused"} />;
}
