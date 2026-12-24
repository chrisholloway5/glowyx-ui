import { ResultMark } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type resultMark from "../content/items/result-mark.ts";

export default function ResultMarkVariant(props: CombinationOf<typeof resultMark>) {
  // Still, or a table of all of them would draw itself 72 times at once.
  return <ResultMark {...props} animated={false} />;
}
