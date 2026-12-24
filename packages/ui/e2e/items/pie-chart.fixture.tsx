// Charts with awkward numbers and names, for pie-chart.spec.ts.
import { createRoot } from "react-dom/client";
import { PieChart } from "../../src/components/charts/pie-chart.js";

const orders = { key: "orders", label: "Orders" } as const;
const close = [
  { from: "Search", orders: 900 },
  { from: "Newsletter of the shop", orders: 12 },
  { from: "Partners", orders: 11 },
  { from: "Fairs and markets", orders: 10 },
  { from: "Post", orders: 9 },
];

/** Four thin slices side by side, whose names would lie on one another. */
export function Close() {
  return (
    <PieChart
      data={close}
      index="from"
      series={orders}
      defaultValue={null}
      label="Close slices"
      locale="en-US"
    />
  );
}

export function Half() {
  return (
    <PieChart
      data={close}
      index="from"
      series={orders}
      shape="half"
      size="lg"
      explode={["Post"]}
      label="Half"
      locale="en-US"
    />
  );
}

export function Ten() {
  const rows = Array.from({ length: 10 }, (_, i) => ({ from: `Shop number ${i + 1}`, orders: 10 }));
  return (
    <PieChart
      data={rows}
      index="from"
      series={orders}
      maxSegments={10}
      size="lg"
      label="Ten slices"
      locale="en-US"
    />
  );
}

/** On the slices where they fit. */
export function Inside() {
  return (
    <PieChart
      data={[
        { from: "Search", orders: 50 },
        { from: "Direct", orders: 30 },
        { from: "Donaudampfschifffahrtsgesellschaft", orders: 20 },
      ]}
      index="from"
      series={orders}
      labels="inside"
      label="Inside"
      locale="en-US"
    />
  );
}

/** The slice at the top is pulled out and picked: it comes out as far as one can. */
export function Out() {
  return (
    <PieChart
      data={[
        { from: "Search", orders: 30 },
        { from: "Direct", orders: 40 },
        { from: "Email", orders: 30 },
      ]}
      index="from"
      series={orders}
      shape="half"
      size="lg"
      explode={["Direct"]}
      defaultValue="Direct"
      label="Pulled out"
      locale="en-US"
    />
  );
}

export function One() {
  return (
    <PieChart
      data={[{ from: "Search", orders: 50 }]}
      index="from"
      series={orders}
      patterns
      label="One slice"
      locale="en-US"
    />
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: 24, padding: 16 }}>
      <Close />
      <Half />
      <Ten />
      <Inside />
      <Out />
      <One />
    </main>,
  );
