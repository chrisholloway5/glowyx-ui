import { BumpChart } from "glowyx-ui";

// Only the places in the chart are known: whatever isn't among them has none that week.
const weeks = [
  { week: "Week 1", harbour: 1, lanterns: 2, meridian: 3, driftwood: 4, embers: 5 },
  { week: "Week 2", harbour: 1, lanterns: 3, meridian: 2, driftwood: 5, skyline: 4 },
  { week: "Week 3", harbour: 2, lanterns: 5, meridian: 1, skyline: 3, paperPlanes: 4 },
  { week: "Week 4", harbour: 3, meridian: 2, skyline: 1, paperPlanes: 4, embers: 5 },
  { week: "Week 5", harbour: 5, meridian: 3, skyline: 1, paperPlanes: 2, embers: 4 },
  { week: "Week 6", meridian: 4, skyline: 2, paperPlanes: 1, embers: 3, driftwood: 5 },
];

export default function BumpChartEntering() {
  return (
    <BumpChart
      data={weeks}
      index="week"
      series={[
        { key: "harbour", label: "Harbour" },
        { key: "lanterns", label: "Lanterns" },
        { key: "meridian", label: "Meridian" },
        { key: "driftwood", label: "Driftwood" },
        { key: "embers", label: "Embers" },
        { key: "skyline", label: "Skyline" },
        { key: "paperPlanes", label: "Paper Planes" },
      ]}
      values="rank"
      top={5}
      label="The five most played songs"
      className="w-full max-w-2xl"
    />
  );
}
