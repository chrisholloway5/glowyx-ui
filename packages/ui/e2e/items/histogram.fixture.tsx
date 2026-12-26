import { Histogram } from "glowyx-ui";

/** Ranges as uneven as a database may hand them over. The area of a bar stands for its count. */
export const Uneven = () => (
  <Histogram
    ranges={[
      { from: 0, to: 5, count: 50 },
      { from: 5, to: 20, count: 300 },
      { from: 20, to: 30, count: 100 },
      { from: 30, to: 90, count: 450 },
    ]}
    valueLabel="Age"
    countLabel="Visitors"
    label="Visitors"
    locale="en-US"
    animate="none"
  />
);

const values = Array.from({ length: 300 }, (_, i) => {
  const part = (i + 0.5) / 300;
  return { ms: Math.round(210 * (part / (1 - part)) ** 0.22) };
});

export const Many = () => (
  <Histogram
    data={values}
    valueKey="ms"
    curve
    markers={["median"]}
    format={{ style: "unit", unit: "millisecond" }}
    label="Times"
    locale="en-US"
    animate="none"
  />
);
