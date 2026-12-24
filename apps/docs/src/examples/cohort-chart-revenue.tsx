import { CohortChart } from "glowyx-ui";

const spent = [
  { label: "Q1 2025", size: 310, values: [18600, 14100, 13400, 12900, 13800] },
  { label: "Q2 2025", size: 285, values: [16900, 12200, 11900, 12600] },
  { label: "Q3 2025", size: 342, values: [21400, 17300, 17900] },
  { label: "Q4 2025", size: 398, values: [26200, 20800] },
  { label: "Q1 2026", size: 366, values: [9400] },
];

export default function CohortChartRevenue() {
  return (
    <CohortChart
      data={spent}
      show="count"
      partialLast
      periodLabel="Quarter"
      sizeLabel="Buyers"
      partialLabel="Quarter still running"
      label="What buyers spend, by the quarter of their first order"
      format={{ style: "currency", currency: "USD", notation: "compact" }}
      sizeFormat={{}}
      locale="en-US"
      className="mx-auto"
    />
  );
}
