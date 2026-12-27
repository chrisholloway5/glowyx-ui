import { RecurrenceEditor, RecurrenceSelect } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/recurrence-editor.ts";

const rules = {
  daily: "FREQ=DAILY;COUNT=5",
  weekly: "FREQ=WEEKLY;INTERVAL=2;BYDAY=TU,TH",
  monthly: "FREQ=MONTHLY;BYDAY=4TH;UNTIL=20271224",
  yearly: "FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=24",
};

export default function RecurrenceEditorVariant({
  anatomy,
  frequency,
  size,
  state,
}: CombinationOf<typeof item>) {
  const props = {
    start: "2026-12-24",
    locale: "en-GB",
    size,
    disabled: state === "disabled",
    defaultValue: state === "foreign" ? "FREQ=MONTHLY;BYDAY=FR;BYMONTHDAY=13" : rules[frequency],
  };
  return (
    <div className="w-96 max-w-full">
      {anatomy === "select" ? (
        <RecurrenceSelect {...props} />
      ) : (
        <RecurrenceEditor {...props} readOnly={state === "read-only"} />
      )}
    </div>
  );
}
