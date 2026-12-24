import { ParetoChart } from "glowyx-ui";

const returns = [
  { reason: "Too large", parcels: 48 },
  { reason: "Too small", parcels: 61 },
  { reason: "Damaged", parcels: 19 },
  { reason: "Late", parcels: 12 },
  { reason: "Colour", parcels: 27 },
  { reason: "Wrong item", parcels: 9 },
  { reason: "Changed mind", parcels: 14 },
];

export default function ParetoChartBasic() {
  return (
    <ParetoChart
      data={returns}
      index="reason"
      valueKey="parcels"
      valueLabel="Parcels"
      label="Reasons for returns"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
