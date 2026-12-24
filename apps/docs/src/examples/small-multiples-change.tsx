import { SmallMultiples } from "glowyx-ui";

const quarters = ["Q1", "Q2", "Q3", "Q4"];

const products = {
  Notebooks: [18400, 19100, 18700, 19600],
  Pens: [9200, 9900, 11800, 14300],
  Paper: [15100, 14600, 13200, 12800],
  Bags: [6400, 9800, 13900, 17200],
  Desks: [12300, 12100, 12600, 13400],
};

const revenue = Object.entries(products).flatMap(([product, amounts]) =>
  amounts.map((amount, i) => ({ product, quarter: quarters[i] ?? "", amount })),
);

export default function SmallMultiplesChange() {
  return (
    <SmallMultiples
      data={revenue}
      index="quarter"
      groupKey="product"
      series={[{ key: "amount", label: "Revenue" }]}
      chart="bar"
      order="change"
      indexAxis={{ labels: "auto" }}
      label="Revenue by product, the largest rise first"
      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
      locale="en-US"
      className="w-full max-w-3xl"
    />
  );
}
