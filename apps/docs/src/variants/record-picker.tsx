import { RecordPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/record-picker.ts";

const record = { id: "1", name: "Aster Bakery" };
const shared = {
  load: async () => ({ items: [record] }),
  getId: ({ id }: typeof record) => id,
  getTitle: ({ name }: typeof record) => name,
  kindLabel: { one: "customer", other: "customers" },
  knownRecords: [record],
  "aria-label": "Customer",
};

export default function RecordPickerVariant({ size, choice }: CombinationOf<typeof entry>) {
  return choice === "multiple" ? (
    <RecordPicker<typeof record, true> {...shared} size={size} multiple defaultValue={["1"]} />
  ) : (
    <RecordPicker {...shared} size={size} defaultValue="1" />
  );
}
