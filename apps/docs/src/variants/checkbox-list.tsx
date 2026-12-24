import { CheckboxList, CheckboxListNone, CheckboxListOther } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type checkboxList from "../content/items/checkbox-list.ts";

const rooms = ["Kitchen", "Bedroom", "Hall", "Office", "Garden", "Cellar"].map((name) => ({
  value: name,
  label: name,
}));

export default function CheckboxListVariant({
  columns,
  size,
  extras,
  state,
}: CombinationOf<typeof checkboxList>) {
  const isTicked = state === "partly ticked" || state === "at the limit";
  const other = extras === "other" ? ["other"] : [];
  return (
    <CheckboxList
      aria-label="Rooms"
      options={rooms}
      columns={Number(columns) as 1 | 2 | 3}
      size={size}
      all={extras === "all" ? "All rooms" : undefined}
      search={extras === "search"}
      max={state === "at the limit" ? 2 + other.length : undefined}
      disabled={state === "disabled"}
      aria-invalid={state === "invalid" || undefined}
      defaultValue={[...(isTicked ? ["Kitchen", "Office"] : []), ...other]}
      className={columns === "1" ? "w-56 max-w-full" : "w-136 max-w-full"}
    >
      {extras === "none of these" && <CheckboxListNone />}
      {extras === "other" && <CheckboxListOther />}
    </CheckboxList>
  );
}
