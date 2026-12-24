import { FunnelChart } from "glowyx-ui";

const steps = [
  { step: "Shop visited", people: 12400 },
  { step: "Product viewed", people: 7800 },
  { step: "Added to cart", people: 2900 },
  { step: "Checkout started", people: 1650 },
  { step: "Order paid", people: 1180 },
];

export default function FunnelChartBasic() {
  return (
    <FunnelChart
      data={steps}
      index="step"
      series={{ key: "people", label: "People" }}
      highlightDrop
      label="From visit to payment"
      locale="en-US"
      className="w-full max-w-xl"
    />
  );
}
