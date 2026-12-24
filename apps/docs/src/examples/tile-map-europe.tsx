import { TileMap } from "glowyx-ui";

const minutes = [
  { country: "AT", wait: 14 },
  { country: "BE", wait: 9 },
  { country: "CH", wait: 11 },
  { country: "CZ", wait: 18 },
  { country: "DE", wait: 12 },
  { country: "DK", wait: 7 },
  { country: "EE", wait: 6 },
  { country: "ES", wait: 27 },
  { country: "FI", wait: 8 },
  { country: "FR", wait: 21 },
  { country: "GB", wait: 16 },
  { country: "GR", wait: 34 },
  { country: "HR", wait: 25 },
  { country: "HU", wait: 23 },
  { country: "IE", wait: 13 },
  { country: "IT", wait: 29 },
  { country: "LT", wait: 12 },
  { country: "LU", wait: 6 },
  { country: "LV", wait: 11 },
  { country: "NL", wait: 5 },
  { country: "NO", wait: 9 },
  { country: "PL", wait: 19 },
  { country: "PT", wait: 24 },
  { country: "RO", wait: 31 },
  { country: "SE", wait: 7 },
  { country: "SI", wait: 17 },
  { country: "SK", wait: 20 },
];

export default function TileMapEurope() {
  return (
    <TileMap
      data={minutes}
      index="country"
      series={{ key: "wait", label: "First answer" }}
      layout="europe"
      tile="hexagon"
      showValues
      label="Minutes until support first answers"
      noValueLabel="Not served yet"
      locale="en-US"
      className="mx-auto"
    />
  );
}
