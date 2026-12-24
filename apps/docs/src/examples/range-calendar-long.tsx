import { RangeCalendar } from "glowyx-ui";

export default function RangeCalendarLong() {
  return (
    <RangeCalendar
      aria-label="Parental leave"
      size="sm"
      caption="menus"
      showSummary
      defaultValue={{ start: "2027-02-15", end: "2027-05-14" }}
    />
  );
}
