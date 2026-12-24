import { TileMap, type TilePlace } from "glowyx-ui";

const districts: TilePlace[] = [
  { id: "harbour", name: "Harbour", short: "Ha", column: 1, row: 0 },
  { id: "old-mill", name: "Old Mill", short: "Mi", column: 2, row: 0 },
  { id: "northgate", name: "Northgate", short: "No", column: 3, row: 0 },
  { id: "fishers-row", name: "Fishers Row", short: "Fi", column: 0, row: 1 },
  { id: "market", name: "Market", short: "Ma", column: 1, row: 1 },
  { id: "castle", name: "Castle", short: "Ca", column: 2, row: 1 },
  { id: "orchard", name: "Orchard", short: "Or", column: 3, row: 1 },
  { id: "meadow", name: "Meadow", short: "Me", column: 1, row: 2 },
  { id: "station", name: "Station", short: "St", column: 2, row: 2 },
];

const change = [
  { district: "harbour", rides: 0.18 },
  { district: "old-mill", rides: 0.04 },
  { district: "northgate", rides: -0.07 },
  { district: "fishers-row", rides: 0.11 },
  { district: "market", rides: 0.23 },
  { district: "castle", rides: -0.02 },
  { district: "orchard", rides: -0.16 },
  { district: "station", rides: 0.09 },
];

export default function TileMapDistricts() {
  return (
    <TileMap
      data={change}
      index="district"
      series={{ key: "rides", label: "Change in a year" }}
      layout={districts}
      scale={{ type: "diverging" }}
      showValues
      size="lg"
      label="Bicycle hire by district"
      format={{ style: "percent", signDisplay: "exceptZero" }}
      locale="en-US"
      className="mx-auto"
    />
  );
}
