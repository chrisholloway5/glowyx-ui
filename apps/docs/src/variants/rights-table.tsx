import { RightsTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type entry from "../content/items/rights-table.ts";

export default function RightsTableVariant(props: CombinationOf<typeof entry>) {
  return (
    <div className="w-80 max-w-full">
      <RightsTable
        {...props}
        search={false}
        roles={[
          { id: "member", label: "Member" },
          { id: "editor", label: "Editor", above: "member" },
        ]}
        groups={[
          {
            id: "plans",
            label: "Plans",
            rights: [
              { id: "see", label: "See" },
              { id: "delete", label: "Delete" },
            ],
          },
        ]}
        defaultValue={{ member: { see: "allow" } }}
      />
    </div>
  );
}
