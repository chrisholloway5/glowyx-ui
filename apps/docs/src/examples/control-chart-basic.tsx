import { ControlChart } from "glowyx-ui";

const grams = [
  502.1, 501.4, 502.8, 501.9, 500.8, 502.3, 503.1, 501.7, 502.5, 501.2, 502.0, 502.9, 501.5, 507.6,
  502.2, 501.6, 502.7, 501.1, 502.4, 501.8,
];
const jars = grams.map((weight, i) => ({ jar: `Jar ${i + 1}`, weight }));

export default function ControlChartBasic() {
  return (
    <ControlChart
      data={jars}
      index="jar"
      valueKey="weight"
      valueLabel="Weight"
      zones
      format={{ style: "unit", unit: "gram" }}
      label="Fill weight of each jar"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
