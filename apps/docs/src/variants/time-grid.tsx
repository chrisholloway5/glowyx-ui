import { TimeGrid, TimeGridColumn, TimeGridHeader } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/time-grid.ts";

const columns = [
  { id: "a", label: "Studio" },
  { id: "b", label: "Workshop" },
];

export default function TimeGridVariant({ hourHeight, hours }: CombinationOf<typeof item>) {
  return (
    <div className="w-72 max-w-full">
      <TimeGrid
        aria-label={`Rooms, ${hourHeight}, ${hours}`}
        columns={columns}
        startHour={8}
        endHour={12}
        hourHeight={hourHeight}
        hourCycle={24}
        locale="en-GB"
        businessHours={hours === "business" ? [{ start: "09:00", end: "11:30" }] : undefined}
      >
        <TimeGridHeader />
        <TimeGridColumn columnId="a" items={[{ id: "1", top: 540, height: 90 }]}>
          {() => (
            <div className="rounded-md border border-transparent border-s-2 border-s-primary bg-secondary px-1.5 text-secondary-foreground text-xs leading-6">
              Pottery
            </div>
          )}
        </TimeGridColumn>
        <TimeGridColumn columnId="b" />
      </TimeGrid>
    </div>
  );
}
