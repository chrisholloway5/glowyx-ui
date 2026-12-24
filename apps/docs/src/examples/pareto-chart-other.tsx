import { ParetoChart } from "glowyx-ui";

const tickets = Object.entries({
  "Reset password": 412,
  "Change address": 268,
  "Missing invoice": 231,
  "Cancel order": 187,
  "Late parcel": 164,
  "Refund status": 143,
  "Voucher rejected": 96,
  "Card declined": 88,
  "Wrong size": 71,
  "Update card": 64,
  "Close account": 52,
  "Gift wrapping": 41,
  "Email unsubscribed": 38,
  "Broken link": 31,
  "Wrong currency": 27,
  "Missing part": 24,
  "Size guide": 22,
  "Opening hours": 19,
  "Tax number": 17,
  "Bulk order": 15,
  "Press question": 12,
  "Job question": 11,
  "Care instructions": 9,
  "Old browser": 8,
  "Duplicate account": 7,
  "Lost receipt": 6,
  "Repair question": 5,
  "Slow page": 4,
  "Typing error": 3,
  "Something else": 2,
}).map(([topic, count]) => ({ topic, count }));

export default function ParetoChartOther() {
  return (
    <ParetoChart
      data={tickets}
      index="topic"
      valueKey="count"
      valueLabel="Tickets"
      otherLabel="All others"
      orientation="horizontal"
      label="Support tickets by topic"
      description="Thirty topics. The nineteen smallest stand together at the end."
      showLabel
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
