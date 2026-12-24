import { Heading } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type heading from "../content/items/heading.ts";

export default function HeadingVariant({ size, weight, tone }: CombinationOf<typeof heading>) {
  return (
    <Heading level={3} size={size} weight={weight} tone={tone}>
      Billing
    </Heading>
  );
}
