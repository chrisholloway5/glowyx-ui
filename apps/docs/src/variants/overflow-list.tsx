import { Badge, OverflowList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type overflowList from "../content/items/overflow-list.ts";

const towns = ["Lisbon", "Coimbra", "Aveiro", "Porto", "Braga", "Vigo", "Pontevedra", "Santiago"];
const more = ["Lugo", "Oviedo", "Gijón", "Santander", "Bilbao"];

export default function OverflowListVariant({ from, maxRows }: CombinationOf<typeof overflowList>) {
  return (
    <div className="w-60 max-w-full rounded-lg border border-border p-3">
      <OverflowList items={[...towns, ...more]} from={from} maxRows={maxRows} gap={1.5}>
        {(town) => <Badge variant="secondary">{town}</Badge>}
      </OverflowList>
    </div>
  );
}
