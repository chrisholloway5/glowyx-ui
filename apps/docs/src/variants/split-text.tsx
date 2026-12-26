import { SplitText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type splitText from "../content/items/split-text.ts";

export default function SplitTextVariant({ by, order }: CombinationOf<typeof splitText>) {
  return (
    <SplitText by={by} order={order}>
      Light that moves only while you can see it
    </SplitText>
  );
}
