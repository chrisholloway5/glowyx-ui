import { YearCalendar, type YearCalendarSpan } from "glowyx-ui";

const holidays = [
  ["2026-10-26", "2026-10-30", "Autumn half-term"],
  ["2026-12-21", "2027-01-03", "Christmas"],
  ["2027-02-15", "2027-02-19", "Winter half-term"],
  ["2027-03-26", "2027-04-09", "Easter"],
  ["2027-05-31", "2027-06-04", "Summer half-term"],
  ["2027-07-22", "2027-08-31", "Summer"],
] as const;

const exams = { start: "2027-06-14", end: "2027-06-25", tone: "chart-3", label: "Exams" } as const;

const spans: YearCalendarSpan[] = [
  ...holidays.map(
    ([start, end, name]) => ({ start, end, name, tone: "chart-1", label: "Holidays" }) as const,
  ),
  exams,
];

export default function YearCalendarSchool() {
  return (
    <YearCalendar
      aria-label="The school year"
      className="w-full"
      locale="en-GB"
      startMonth={9}
      defaultYear={2026}
      spans={spans}
      legend
    />
  );
}
