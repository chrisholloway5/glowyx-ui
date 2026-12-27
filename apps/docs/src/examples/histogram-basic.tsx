import { Histogram } from "glowyx-ui";

/** Invented times: most of them near the middle, and a few that take much longer. */
const requests = Array.from({ length: 240 }, (_, i) => {
  const part = (i + 0.5) / 240;
  return { ms: Math.round(210 * (part / (1 - part)) ** 0.22) };
});

export default function HistogramBasic() {
  return (
    <Histogram
      data={requests}
      valueKey="ms"
      min={0}
      curve
      markers={["median"]}
      valueLabel="Response time"
      countLabel="Requests"
      format={{ style: "unit", unit: "millisecond" }}
      label="Response times of the search"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
