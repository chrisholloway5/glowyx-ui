import { MarimekkoChart } from "glowyx-ui";

const fruit = [
  { name: "Apples", price: 2.4, tonnes: 310 },
  { name: "Pears", price: 2.9, tonnes: 160 },
  { name: "Plums", price: 3.6, tonnes: 95 },
  { name: "Cherries", price: 7.8, tonnes: 60 },
  { name: "Figs", price: 11.5, tonnes: 28 },
];

export default function MarimekkoChartHeights() {
  return (
    <MarimekkoChart
      data={fruit}
      index="name"
      series={[{ key: "price", label: "Price per kilogram" }]}
      widthKey="tonnes"
      widthLabel="Tonnes sold"
      heights="value"
      legend={false}
      indexLabel="Fruit"
      shareLabel="Share of tonnes"
      ofAllLabel="{share} of the tonnes"
      format={{ style: "currency", currency: "EUR" }}
      label="Price per kilogram, by tonnes sold"
      showLabel
      description="The wider a column, the more was sold. Its area is what it brought in."
      locale="en-US"
      className="w-full max-w-2xl"
    />
  );
}
