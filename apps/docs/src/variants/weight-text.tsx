import { WeightText } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type weightText from "../content/items/weight-text.ts";

export default function WeightTextVariant(props: CombinationOf<typeof weightText>) {
  return (
    <p className="text-3xl">
      <WeightText {...props}>Out on the water</WeightText>
    </p>
  );
}
