import { TileMap } from "glowyx-ui";

const nextDay = {
  AK: 0.08,
  AL: 0.55,
  AR: 0.52,
  AZ: 0.31,
  CA: 0.37,
  CO: 0.44,
  CT: 0.78,
  DC: 0.86,
  DE: 0.83,
  FL: 0.49,
  GA: 0.63,
  HI: 0.05,
  IA: 0.67,
  ID: 0.24,
  IL: 0.88,
  IN: 0.94,
  KS: 0.56,
  KY: 0.91,
  LA: 0.46,
  MA: 0.76,
  MD: 0.85,
  ME: 0.58,
  MI: 0.9,
  MN: 0.64,
  MO: 0.71,
  MS: 0.5,
  MT: 0.19,
  NC: 0.72,
  ND: 0.38,
  NE: 0.59,
  NH: 0.7,
  NJ: 0.84,
  NM: 0.29,
  NV: 0.33,
  NY: 0.81,
  OH: 0.96,
  OK: 0.48,
  OR: 0.28,
  PA: 0.92,
  RI: 0.75,
  SC: 0.65,
  SD: 0.42,
  TN: 0.79,
  TX: 0.43,
  UT: 0.35,
  VA: 0.82,
  VT: 0.66,
  WA: 0.3,
  WI: 0.8,
  WV: 0.87,
  WY: 0.27,
};

export default function TileMapBasic() {
  return (
    <TileMap
      data={Object.entries(nextDay).map(([state, share]) => ({ state, share }))}
      index="state"
      series={{ key: "share", label: "Next day" }}
      layout="us-states"
      label="Orders that arrive the next day"
      format={{ style: "percent" }}
      locale="en-US"
      className="mx-auto"
    />
  );
}
