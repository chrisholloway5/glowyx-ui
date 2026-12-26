import { fromRows, SunburstChart } from "glowyx-ui";

const folders = [
  { id: 1, above: null, folder: "Archive", gigabytes: null },
  { id: 2, above: 1, folder: "Photos", gigabytes: null },
  { id: 3, above: 1, folder: "Video", gigabytes: null },
  { id: 4, above: 1, folder: "Papers", gigabytes: 14 },
  { id: 5, above: 2, folder: "2024", gigabytes: null },
  { id: 6, above: 2, folder: "2025", gigabytes: null },
  { id: 7, above: 2, folder: "2026", gigabytes: 38 },
  { id: 8, above: 3, folder: "Weddings", gigabytes: null },
  { id: 9, above: 3, folder: "Interviews", gigabytes: 61 },
  { id: 10, above: 5, folder: "Coast", gigabytes: null },
  { id: 11, above: 5, folder: "City", gigabytes: 22 },
  { id: 12, above: 6, folder: "Alps", gigabytes: 47 },
  { id: 13, above: 6, folder: "Garden", gigabytes: 9 },
  { id: 14, above: 8, folder: "Raw", gigabytes: 74 },
  { id: 15, above: 8, folder: "Cut", gigabytes: 25 },
  { id: 16, above: 10, folder: "Raw", gigabytes: 31 },
  { id: 17, above: 10, folder: "Edited", gigabytes: 12 },
];

const archive = fromRows(folders, {
  id: "id",
  parent: "above",
  name: "folder",
  value: "gigabytes",
});

export default function SunburstChartRows() {
  return (
    <SunburstChart
      data={archive}
      levels={2}
      label="Space used by folder"
      valueLabel="Size"
      indexLabel="Folder"
      format={{ style: "unit", unit: "gigabyte" }}
      className="w-full"
    />
  );
}
