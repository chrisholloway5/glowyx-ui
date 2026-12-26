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
      <SlopeChart
        data={data.slice(0, 3).map((row) => ({ ...row, shop: `${row.shop} at the old harbour` }))}
        index="shop"
        columns={[
          { key: "before", label: "Before the great move of all offices" },
          { key: "after", label: "After the great move of all offices" },
        ]}
        label="Long heads"
        locale="en-US"
        animate="none"
        style={{ maxWidth: "24rem" }}
      />
      <SlopeChart
        data={["WWW", "MWM", "Eva"].map((shop, i) => ({ shop, before: i, after: 9 - i * 3 }))}
        index="shop"
        columns={[
          { key: "before", label: "Before" },
          { key: "after", label: "After" },
        ]}
        label="Wide letters"
        locale="en-US"
        animate="none"
      />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
