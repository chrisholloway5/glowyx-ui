import { DescriptionList } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type descriptionList from "../content/items/description-list.ts";

const columnsOf = { "1": 1, "2": 2, "3": 3, auto: "auto" } as const;

export default function DescriptionListVariant({
  layout,
  columns,
  size,
  lines,
}: CombinationOf<typeof descriptionList>) {
  return (
    <div className={columns === "1" ? "w-[25rem] max-w-full" : "w-[44rem] max-w-full"}>
      <DescriptionList
        layout={layout}
        columns={columnsOf[columns]}
        size={size}
        lines={lines === "on"}
        termWidth="7rem"
        items={[
          { term: "Order", value: "A-10428" },
          { term: "Placed", value: "24 December" },
          { term: "Total", value: "£12.00" },
          { term: "Note", value: null },
        ]}
      />
    </div>
  );
}
