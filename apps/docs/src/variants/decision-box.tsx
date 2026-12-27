import { DecisionBox } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/decision-box.ts";

export default function DecisionBoxVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <DecisionBox {...props} subject="the holiday of Ana" />
    </div>
  );
}
