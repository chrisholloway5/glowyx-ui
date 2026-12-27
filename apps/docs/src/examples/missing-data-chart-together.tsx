import { MissingDataChart } from "glowyx-ui";

// Readings of a weather station: when the power goes, the whole mast is silent at once.
const readings = Array.from({ length: 2000 }, (_, i) => {
  const power = i % 97 < 6;
  return {
    wind: power || i % 251 === 0 ? null : 3 + (i % 9),
    rain: power ? null : i % 4,
    temperature: power || i % 89 === 0 ? Number.NaN : 8 + (i % 11),
    pressure: i % 53 === 0 ? null : 1000 + (i % 30),
  };
});

export default function MissingDataChartTogether() {
  return (
    <MissingDataChart
      className="w-full max-w-xl"
      rows={readings}
      columns={[
        { id: "wind", label: "Wind" },
        { id: "rain", label: "Rain" },
        { id: "temperature", label: "Temperature" },
        { id: "pressure", label: "Pressure" },
      ]}
      view="together"
      defaultValue="rain"
      label="Gaps in the readings"
    />
  );
}
