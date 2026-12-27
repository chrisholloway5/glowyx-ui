import { InstitutionPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/institution-picker.ts";

const schools = [{ id: "north", name: "Northfield College", town: "Leeds" }];

export default function InstitutionPickerVariant({ size }: CombinationOf<typeof entry>) {
  return <InstitutionPicker size={size} institutions={schools} aria-label="School" />;
}
