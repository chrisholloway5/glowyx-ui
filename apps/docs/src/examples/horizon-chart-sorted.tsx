import { HorizonChart } from "glowyx-ui";

const stations = [
  { key: "north", label: "Northgate" },
  { key: "mill", label: "Mill Lane" },
  { key: "park", label: "Park Road" },
  { key: "bridge", label: "Bridge Street" },
  { key: "school", label: "School Hill" },
  { key: "ring", label: "Ring Road" },
  { key: "market", label: "Market Square" },
  { key: "wood", label: "Woodside" },
] as const;

/** Made-up fine dust for each hour of a day, in micrograms: two rush hours, and a fire near one station. */
const hours = Array.from({ length: 24 }, (_, hour) => {
  const at = (base: number, traffic: number, fire = 0) =>
    Math.round(
      base +
        traffic * (Math.exp(-(((hour - 8) / 1.6) ** 2)) + Math.exp(-(((hour - 18) / 2.2) ** 2))) +
        fire * Math.exp(-(((hour - 13) / 1.4) ** 2)),
    );
  return {
    hour: `${String(hour).padStart(2, "0")}:00`,
    north: at(9, 14),
    mill: at(7, 9),
    park: at(6, 5, 66),
    bridge: at(11, 27),
    school: at(8, 18),
    ring: at(16, 41),
    market: at(10, 22),
    wood: at(4, 3),
  };
});

export default function HorizonChartSorted() {
  return (
    <HorizonChart
      data={hours}
      index="hour"
      series={stations}
      sort="peak"
      bands={4}
      indexAxis={{ title: "Hour of the day" }}
      label="Fine dust at eight stations, in micrograms per cubic metre"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
