import { OpeningHours, OpeningHoursStatus, OpeningHoursTable } from "glowyx-ui";

const evening = [{ start: "18:00", end: "23:00" }];
const late = [
  { start: "12:00", end: "15:00" },
  { start: "18:00", end: "02:00" },
];
const hours = {
  timeZone: "Europe/London",
  week: { 2: evening, 3: evening, 4: evening, 5: late, 6: late },
  overrides: [
    { date: "2026-12-24", spans: [{ start: "12:00", end: "16:00" }], label: "Christmas Eve" },
    { date: "2026-12-25", spans: [], label: "Christmas" },
    { date: "2026-12-26", spans: [], label: "Christmas" },
  ],
};

export default function OpeningHoursHolidays() {
  return (
    <section className="flex w-full max-w-xs flex-col gap-3">
      <h3 className="font-semibold">Juniper Kitchen</h3>
      {/* `at` stands still for this example. Without it, the reader's clock counts. */}
      <OpeningHours hours={hours} at="2026-12-23T19:30:00Z" locale="en-GB">
        <OpeningHoursStatus />
        <OpeningHoursTable />
      </OpeningHours>
    </section>
  );
}
