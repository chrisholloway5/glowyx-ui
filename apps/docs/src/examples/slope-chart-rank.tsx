import { SlopeChart } from "glowyx-ui";

const reasons = [
  { reason: "Delivery time", last: 1840, now: 960 },
  { reason: "Wrong size", last: 1520, now: 1610 },
  { reason: "Damaged parcel", last: 1210, now: 480 },
  { reason: "Invoice", last: 870, now: 890 },
  { reason: "Discount code", last: 640, now: 1130 },
  { reason: "Account and password", last: 610, now: 720 },
  { reason: "Gift card", last: 230, now: 340 },
];

export default function SlopeChartRank() {
  return (
    <SlopeChart
      data={reasons}
      index="reason"
      columns={[
        { key: "last", label: "Last year" },
        { key: "now", label: "This year" },
      ]}
      rank
      colorBy="none"
      highlight={["Delivery time", "Discount code"]}
      label="Why people write to us, by number of messages"
      className="w-full max-w-lg"
    />
  );
}
