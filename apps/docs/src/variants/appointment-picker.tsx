import { AppointmentPicker } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/appointment-picker.ts";

const days = [3, 4, 5, 6, 10, 11, 12, 17, 19, 20, 26];
const slots = days.flatMap((day) =>
  ["09:00", "09:45", "11:15", "14:00", "16:30"]
    .slice(day % 3)
    .map((time) => `2036-03-${String(day).padStart(2, "0")}T${time}:00Z`),
);
const given = {
  default: slots,
  booked: slots,
  loading: null,
  empty: [],
  // This one asks, and gets no answer.
  error: undefined,
};
const chosen = { start: "2036-03-04T11:15:00Z", end: "2036-03-04T12:00:00Z" };

export default function AppointmentPickerVariant({
  layout,
  confirm,
  state,
}: CombinationOf<typeof item>) {
  return (
    <AppointmentPicker
      // Until the answer has failed, this is all that tells it from the one still on its way.
      data-fails={state === "error" ? "" : undefined}
      aria-label="Eye test"
      className={layout === "columns" ? "w-144 max-w-full" : "w-80 max-w-full"}
      layout={layout}
      locale="en-GB"
      timeZone="Europe/London"
      now="2036-03-03T08:00:00Z"
      min="2036-03-03"
      duration={45}
      slots={given[state]}
      getSlots={state === "error" ? () => Promise.reject(new Error("Offline")) : undefined}
      onError={() => {}}
      defaultValue={state === "booked" || confirm === "inline" ? chosen : null}
      readOnly={state === "booked"}
      onConfirm={confirm === "inline" ? () => {} : undefined}
    />
  );
}
