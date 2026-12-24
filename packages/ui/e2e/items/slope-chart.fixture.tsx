// Thirty lines whose ends lie close together, for slope-chart.spec.ts.
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { SlopeChart } from "../../src/components/charts/slope-chart.js";

const data = Array.from({ length: 30 }, (_, i) => ({
  shop: `Shop ${i + 1}`,
  before: 40 + ((i * 7) % 30),
  after: 40 + ((i * 11) % 17),
}));

function Page() {
  const [shop, setShop] = useState<string | null>(null);
  return (
    <>
      <SlopeChart
        data={data}
        index="shop"
        columns={[
          { key: "before", label: "Before" },
          { key: "after", label: "After" },
        ]}
        value={shop}
        onValueChange={setShop}
        size="lg"
        label="Visitors by shop"
        locale="en-US"
        animate="none"
        style={{ maxWidth: "24rem" }}
      />
      <output>{shop}</output>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
