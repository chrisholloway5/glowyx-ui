import { Prose } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type prose from "../content/items/prose.ts";

export default function ProseVariant(props: CombinationOf<typeof prose>) {
  return (
    <Prose {...props} className="w-64 max-w-full">
      <h2>Low water</h2>
      <p>
        Leave two hours <a href="#before">before it</a>.
      </p>
      <h3>To take along</h3>
      <ul>
        <li>Boots</li>
        <li>A map of the bay</li>
      </ul>
      <hr />
      <p>Turn round in time.</p>
    </Prose>
  );
}
