import { ChartLegend } from "glowyx-ui";

export default function ChartLegendBasic() {
  return (
    <ChartLegend
      series={[
        { key: "north", label: "North" },
        { key: "south", label: "South" },
        { key: "online", label: "Online" },
      ]}
    />
  );
}
