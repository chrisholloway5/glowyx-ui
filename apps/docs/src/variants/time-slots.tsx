import { TimeSlots } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/time-slots.ts";

const slots = [
  "2026-12-24T09:00:00Z",
  "2026-12-24T09:45:00Z",
  "2026-12-24T11:15:00Z",
  "2026-12-24T14:00:00Z",
  "2026-12-24T16:30:00Z",
];
const second = "2026-12-24T09:45:00Z";

export default function TimeSlotsVariant({
  layout,
  size,
  selection,
  state,
}: CombinationOf<typeof item>) {
  const look = {
    date: "2026-12-24",
    layout,
    size,
    timeZone: "Europe/London",
    locale: "en-GB",
    className: "w-72 max-w-full",
    showTaken: true,
    loading: state === "loading",
    slots:
      state === "empty"
        ? []
        : state === "taken"
          ? slots.map((start) => ({ start, disabled: start === second }))
          : slots,
    onFindNext: () => {},
  };
  const chosen = state === "selected" ? [second, "2026-12-24T14:00:00Z"] : [];
  if (selection === "multiple") return <TimeSlots {...look} multiple defaultValue={chosen} />;
  return <TimeSlots {...look} defaultValue={chosen[0] ?? null} />;
}
