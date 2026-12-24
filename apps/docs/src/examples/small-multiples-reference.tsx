import { SmallMultiples } from "glowyx-ui";

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const branches = {
  Harbour: [21, 19, 22, 24, 29, 41, 38],
  Station: [38, 41, 40, 39, 35, 14, 11],
  "Market Square": [25, 27, 26, 30, 34, 45, 31],
  University: [33, 36, 35, 34, 24, 9, 8],
};

const waits = Object.entries(branches).flatMap(([branch, minutes]) =>
  minutes.map((visits, i) => ({ branch, day: days[i] ?? "", visits })),
);
const average = days.map((day) => {
  const all = waits.filter((row) => row.day === day);
  return {
    branch: "Average",
    day,
    visits: Math.round(all.reduce((sum, row) => sum + row.visits, 0) / all.length),
  };
});

export default function SmallMultiplesReference() {
  return (
    <SmallMultiples
      data={[...waits, ...average]}
      index="day"
      groupKey="branch"
      series={[{ key: "visits", label: "Branch" }]}
      chart="area"
      reference="Average"
      columns={2}
      size="lg"
      label="Visits an hour, against the average of all branches"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
