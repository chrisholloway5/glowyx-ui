import { WaffleChart } from "glowyx-ui";

export default function WaffleChartOneShare() {
  return (
    <div className="flex items-center gap-6">
      <WaffleChart
        data={[{ part: "Raised", amount: 15500 }]}
        index="part"
        series={{ key: "amount", label: "Amount" }}
        total={50000}
        label="Raised for the new library"
        format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
        locale="en-US"
        size="sm"
        legend="none"
      />
      <div>
        <p className="font-semibold text-3xl tabular-nums">31%</p>
        <p className="text-muted-foreground text-sm">$15,500 of $50,000 for the new library</p>
      </div>
    </div>
  );
}
