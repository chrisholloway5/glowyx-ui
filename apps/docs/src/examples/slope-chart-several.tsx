import { SlopeChart } from "glowyx-ui";

// The library in Elmswood was closed for works in 2024, and the one in Kilnworth has been since.
const libraries = [
  { library: "Ashford", y2022: 48_200, y2023: 51_900, y2024: 57_300, y2025: 61_400 },
  { library: "Brackley", y2022: 39_500, y2023: 38_100, y2024: 36_700, y2025: 33_800 },
  { library: "Elmswood", y2022: 27_300, y2023: 25_900, y2024: null, y2025: 44_100 },
  { library: "Kilnworth", y2022: 21_800, y2023: 19_400, y2024: 17_900, y2025: null },
  { library: "Oakhaven", y2022: 12_600, y2023: 18_200, y2024: 24_900, y2025: 27_500 },
];

export default function SlopeChartSeveral() {
  return (
    <SlopeChart
      data={libraries}
      index="library"
      columns={[
        { key: "y2022", label: "2022" },
        { key: "y2023", label: "2023" },
        { key: "y2024", label: "2024" },
        { key: "y2025", label: "2025" },
      ]}
      colorBy="row"
      labels="end"
      label="Visits to the libraries"
      className="w-full max-w-xl"
    />
  );
}
