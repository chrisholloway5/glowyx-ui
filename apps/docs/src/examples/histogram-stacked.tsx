import { Histogram } from "glowyx-ui";

/** Invented weights, from a middle and how far the values lie from it. */
const parcels = (service: string, count: number, middle: number, spread: number) =>
  Array.from({ length: count }, (_, i) => {
    const part = (i + 0.5) / count;
    return { service, kilos: Math.round(middle * (part / (1 - part)) ** spread * 10) / 10 };
  });
const sent = [
  ...parcels("Letter box", 130, 1.1, 0.2),
  ...parcels("Door", 90, 3.2, 0.24),
  ...parcels("Pick-up", 60, 5, 0.18),
];

export default function HistogramStacked() {
  return (
    <Histogram
      data={sent}
      valueKey="kilos"
      groupKey="service"
      layout="stacked"
      binWidth={1}
      min={0}
      max={12}
      valueLabel="Weight"
      format={{ style: "unit", unit: "kilogram" }}
      label="Parcels of last week"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
