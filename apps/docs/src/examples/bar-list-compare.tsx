import { BarList } from "glowyx-ui";

const countries = [
  { name: "Germany", value: 48200, before: 43100 },
  { name: "France", value: 31900, before: 34600 },
  { name: "Netherlands", value: 18700, before: 18700 },
  { name: "Portugal", value: 9400, before: 0 },
  { name: "Ireland", value: 6100, before: 5900 },
];

export default function BarListCompare() {
  return (
    <BarList
      data={countries}
      compare
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Sales by country, and the change since last week"
      locale="en-US"
      className="w-full max-w-md"
    />
  );
}
