import { ScopePicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/scope-picker.ts";

export default function ScopePickerVariant({ size }: CombinationOf<typeof entry>) {
  return (
    <ScopePicker
      size={size}
      className="w-72"
      nodes={[{ id: "sales", name: "Sales" }]}
      getId={(unit) => unit.id}
      getLabel={(unit) => unit.name}
      getChildren={() => undefined}
    />
  );
}
