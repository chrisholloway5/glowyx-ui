import { CalendarFrame, useCalendarMonths } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/calendar-parts.ts";

export default function CalendarPartsVariant({ size, caption, state }: CombinationOf<typeof item>) {
  const calendar = useCalendarMonths({
    locale: "en-GB",
    today: "2026-12-10",
    selected: "2026-12-24",
    disabled: state === "disabled",
    dayState: (date) => ({
      selected: date === "2026-12-24",
      ...(state === "marks" &&
        (date === "2026-12-15" || date === "2026-12-18") && {
          marks: [{ tone: "chart-1", label: "events", count: Number(date.slice(9)) - 4 }],
        }),
    }),
  });
  return (
    <CalendarFrame
      aria-label={`Calendar, ${size}, ${caption}, ${state}`}
      calendar={calendar}
      size={size}
      caption={caption}
    />
  );
}
