import { YearCalendar, type YearCalendarSpan } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type item from "../content/items/year-calendar.ts";

const holidays = ["2026-01-01", "2026-04-03", "2026-04-06", "2026-08-31", "2026-12-25"];
const spans: YearCalendarSpan[] = [
  { start: "2026-04-01", end: "2026-04-07", tone: "success", label: "Leave" },
  { start: "2026-07-27", end: "2026-08-09", tone: "success", label: "Leave" },
];

export default function YearCalendarVariant({
  selection,
  legend,
  size,
  state,
}: CombinationOf<typeof item>) {
  const props = {
    "aria-label": `${selection}, ${legend}, ${size}, ${state}`,
    className: "w-[28rem] max-w-full",
    locale: "en-GB",
    defaultYear: 2026,
    size,
    legend: legend === "shown",
    loading: state === "loading",
    spans: state === "marked" ? spans : [],
    marks: (date: string) =>
      state === "marked" && holidays.includes(date)
        ? ({ tone: "brand", label: "Public holiday" } as const)
        : null,
  };
  if (selection === "single") {
    return <YearCalendar {...props} selection="single" defaultValue="2026-02-11" />;
  }
  if (selection === "range") {
    return (
      <YearCalendar
        {...props}
        selection="range"
        defaultValue={{ start: "2026-05-28", end: "2026-06-03" }}
      />
    );
  }
  return <YearCalendar {...props} />;
}
