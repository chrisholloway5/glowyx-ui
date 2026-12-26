import { MarimekkoChart } from "glowyx-ui";

const market = [
  { device: "Phones", alder: 62, birch: 48, cedar: 31, others: 39 },
  { device: "Laptops", alder: 28, birch: 11, cedar: 44, others: 17 },
  { device: "Tablets", alder: 24, birch: 9, cedar: 6, others: 11 },
  { device: "Watches", alder: 9, birch: 6, cedar: 1, others: 4 },
];

export default function MarimekkoChartBasic() {
  return (
    <MarimekkoChart
      data={market}
      index="device"
      series={[
        { key: "alder", label: "Alder" },
        { key: "birch", label: "Birch" },
        { key: "cedar", label: "Cedar" },
        { key: "others", label: "Others" },
      ]}
      indexLabel="Device"
      format={{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }}
      label="Sales by device and maker, in millions"
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
