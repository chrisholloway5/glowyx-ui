import { BoxPlot } from "glowyx-ui";

const hours = {
  North: [18, 21, 22, 24, 24, 26, 27, 29, 31, 33, 36, 58],
  East: [26, 29, 31, 32, 34, 35, 37, 38, 41, 44, 47, 52],
  South: [12, 14, 15, 17, 18, 18, 19, 21, 22, 24, 41, 44],
  West: [20, 25, 30, 34, 38, 41, 45, 49, 54, 60, 66, 71],
};
// One row for each parcel.
const parcels = Object.entries(hours).flatMap(([region, list]) =>
  list.map((time) => ({ region, time })),
);

export default function BoxPlotBasic() {
  return (
    <BoxPlot
      data={parcels}
      index="region"
      valueKey="time"
      format={{ style: "unit", unit: "hour" }}
      label="Delivery time by region"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
