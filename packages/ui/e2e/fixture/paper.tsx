// Charts that meet the end of an A4 page, which is 1123px tall. paper.spec.ts prints them.
import { BarChart, DonutChart, LineChart } from "glowyx-ui";
import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";

const data = ["Jan", "Feb", "Mar", "Apr"].map((month, i) => ({ month, sales: 80 - i * 15 }));
const common = { data, index: "month", locale: "en-US" } as const;

/** Starts a page, and puts the chart this far down it. */
function Page({ lead, children }: { lead: number; children: ReactNode }) {
  return (
    <section style={{ breakBefore: "page", width: 320 }}>
      <div style={{ height: lead }} />
      {children}
    </section>
  );
}

function App() {
  return (
    <main>
      <Page lead={980}>
        <LineChart
          {...common}
          series={[{ key: "sales", label: "Sales", color: "#a01010" }]}
          label="Line"
          legend
        />
      </Page>
      <Page lead={980}>
        <BarChart
          {...common}
          series={[{ key: "sales", label: "Sales", color: "#10a010" }]}
          label="Bars"
          legend
        />
      </Page>
      {/* The label fits on the page, and its bar doesn't. */}
      <Page lead={1100}>
        <BarChart
          {...common}
          data={data.slice(0, 1)}
          series={[{ key: "sales", label: "Sales", color: "#a05010" }]}
          label="Rows"
          orientation="horizontal"
        />
      </Page>
      {/* The ring fits on the page, and its legend doesn't. */}
      <Page lead={900}>
        <DonutChart
          {...common}
          series={{ key: "sales", label: "Sales" }}
          colors={["#1010a0", "#a0a010", "#10a0a0", "#a010a0"]}
          label="Donut"
        />
      </Page>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
