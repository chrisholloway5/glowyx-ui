import { BoxPlot } from "glowyx-ui";

const grams = {
  "Batch 1": [498, 501, 503, 504, 506, 507, 509, 511],
  "Batch 2": [492, 495, 496, 499, 500, 502, 503, 505],
  "Batch 3": [507, 509, 514],
};
const loaves = Object.entries(grams).flatMap(([batch, list]) =>
  list.map((weight) => ({ batch, weight })),
);

export default function BoxPlotFew() {
  return (
    <BoxPlot
      data={loaves}
      index="batch"
      valueKey="weight"
      format={{ style: "unit", unit: "gram" }}
      annotations={[{ type: "line", axis: "value", at: 500, label: "Ordered" }]}
      label="Weight of the loaves"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
