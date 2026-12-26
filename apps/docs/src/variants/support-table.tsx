import { SupportTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type supportTable from "../content/items/support-table.ts";

const columns = [
  { id: "a", label: "Solo" },
  { id: "b", label: "Team" },
];
const rows = [
  { id: "pages", label: "Pages", cells: { a: "yes", b: "yes" } },
  {
    id: "guests",
    label: "Guests",
    cells: {
      a: { state: "partly", note: "Up to five." },
      b: { state: "yes", since: "2024" },
    },
  },
  { id: "log", label: "Log", cells: { a: "no", b: "unknown" } },
] as const;

export default function SupportTableVariant({
  notes,
  density,
  scope,
}: CombinationOf<typeof supportTable>) {
  return (
    <SupportTable
      // The place in the table of variants gives each its own name.
      label={`Two plans, ${notes}, ${density}, ${scope}`}
      className="w-72"
      columns={columns}
      rows={rows}
      notes={notes}
      density={density}
      differencesOnly={scope === "differences"}
    />
  );
}
