import { OpeningHours, OpeningHoursStatus, OpeningHoursTable } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/opening-hours.ts";

const day = [{ start: "09:00", end: "18:00" }];
const saturday = [{ start: "10:00", end: "16:00" }];
const shop = {
  timeZone: "Europe/London",
  week: { 1: day, 2: day, 3: day, 4: day, 5: day, 6: saturday },
};
const allDay = [{ start: "00:00", end: "00:00" }];
const always = {
  timeZone: "Europe/London",
  week: { 0: allDay, 1: allDay, 2: allDay, 3: allDay, 4: allDay, 5: allDay, 6: allDay },
};

const moments = {
  open: "2027-03-17T10:00:00Z",
  "closing-soon": "2027-03-17T17:40:00Z",
  closed: "2027-03-20T19:00:00Z",
  "always-open": "2027-03-17T10:00:00Z",
};

export default function OpeningHoursVariant({ part, size, state }: CombinationOf<typeof item>) {
  return (
    <OpeningHours
      hours={state === "always-open" ? always : shop}
      at={moments[state]}
      size={size}
      locale="en-GB"
      className="w-64"
    >
      {part !== "table" && <OpeningHoursStatus announce={false} />}
      {part !== "status" && <OpeningHoursTable />}
    </OpeningHours>
  );
}
