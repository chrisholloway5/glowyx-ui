import { Text } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type text from "../content/items/text.ts";

export default function TextVariant({ size, weight, tone }: CombinationOf<typeof text>) {
  return (
    <Text size={size} weight={weight} tone={tone}>
      Renews in May
    </Text>
  );
}
