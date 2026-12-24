import { Field, FieldLabel, TimeZoneSelect } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/time-zone-select.ts";

export default function TimeZoneSelectVariant({
  size,
  variant,
  state,
}: CombinationOf<typeof item>) {
  return (
    <Field invalid={state === "invalid"} disabled={state === "disabled"} className="w-64">
      <FieldLabel>Time zone</FieldLabel>
      <TimeZoneSelect
        size={size}
        variant={variant}
        defaultValue={state === "default" || state === "invalid" ? null : "Asia/Tokyo"}
        readOnly={state === "read-only"}
        at="2026-12-24T14:30:00Z"
        locale="en-US"
      />
    </Field>
  );
}
