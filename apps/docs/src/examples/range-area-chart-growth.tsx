import { RangeAreaChart } from "glowyx-ui";

const visits = [
  { months: 0, p3: 2.5, p15: 2.9, p85: 3.9, p97: 4.3, weight: 3.4 },
  { months: 2, p3: 4.4, p15: 4.9, p85: 6.3, p97: 7, weight: 5.2 },
  { months: 4, p3: 5.7, p15: 6.2, p85: 7.8, p97: 8.6, weight: 6.5 },
  { months: 6, p3: 6.4, p15: 7.1, p85: 8.9, p97: 9.7, weight: 7.3 },
  { months: 9, p3: 7.2, p15: 7.9, p85: 9.9, p97: 10.9, weight: 8.1 },
  { months: 12, p3: 7.8, p15: 8.6, p85: 10.8, p97: 11.8, weight: 9.2 },
];

export default function RangeAreaChartGrowth() {
  return (
    <RangeAreaChart
      data={visits}
      index="months"
      indexScale="number"
      indexAxis={{ title: "Age in months" }}
      ranges={[
        { key: "most", label: "94 of 100 children", low: "p3", high: "p97" },
        { key: "middle", label: "70 of 100 children", low: "p15", high: "p85" },
      ]}
      nested
      line={{ key: "weight", label: "Mia" }}
      curve="smooth"
      label="Mia's weight in her first year"
      format={{ style: "unit", unit: "kilogram" }}
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
