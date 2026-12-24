import { BumpChart } from "glowyx-ui";

const weeks = [
  {
    week: "Week 1",
    support: 212,
    billing: 188,
    search: 164,
    mobile: 151,
    exports: 96,
    sharing: 90,
  },
  {
    week: "Week 2",
    support: 205,
    billing: 190,
    search: 171,
    mobile: 158,
    exports: 128,
    sharing: 92,
  },
  {
    week: "Week 3",
    support: 190,
    billing: 176,
    search: 180,
    mobile: 149,
    exports: 166,
    sharing: 101,
  },
  {
    week: "Week 4",
    support: 181,
    billing: 162,
    search: 183,
    mobile: 140,
    exports: 185,
    sharing: 97,
  },
  {
    week: "Week 5",
    support: 176,
    billing: 158,
    search: 181,
    mobile: 143,
    exports: 203,
    sharing: 88,
  },
];

export default function BumpChartHighlight() {
  return (
    <BumpChart
      data={weeks}
      index="week"
      series={[
        { key: "support", label: "Support" },
        { key: "billing", label: "Billing" },
        { key: "search", label: "Search" },
        { key: "mobile", label: "Mobile app" },
        { key: "exports", label: "Exports" },
        { key: "sharing", label: "Sharing" },
      ]}
      highlight="exports"
      labels="end"
      label="What people ask about, by number of tickets"
      className="w-full max-w-xl"
    />
  );
}
