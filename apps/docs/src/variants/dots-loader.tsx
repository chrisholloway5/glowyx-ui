import { DotsLoader } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type dotsLoader from "../content/items/dots-loader.ts";

export default function DotsLoaderVariant(props: CombinationOf<typeof dotsLoader>) {
  return <DotsLoader decorative {...props} />;
}
