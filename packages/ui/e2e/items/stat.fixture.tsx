import {
  Stat,
  StatChange,
  StatChart,
  StatDetail,
  StatGroup,
  StatLabel,
  StatValue,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const usd = { style: "currency", currency: "USD" } as const;

function Loading() {
  const [loading, setLoading] = useState(false);
  return (
    <div style={{ width: 240 }}>
      <button type="button" onClick={() => setLoading(!loading)}>
        Load
      </button>
      <Stat surface="card" loading={loading} data-testid="loading">
        <StatLabel>Orders</StatLabel>
        <StatValue value={1284} />
        <StatChange value={0.1} from="from the same month of the year before" />
        <StatDetail>Without returns</StatDetail>
        <StatChart>
          <div style={{ height: 40 }}>Chart</div>
        </StatChart>
      </Stat>
    </div>
  );
}

const widths = [140, 170, 220, 420];
const figures = [12, 48200.5, 1234567.89, 9876543210.12];

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Loading />
      {widths.map((width) => (
        <div key={width} data-testid={`tiles-${width}`} style={{ width }}>
          {figures.map((figure) => (
            <Stat key={figure} surface="card">
              <StatLabel>Revenue</StatLabel>
              <StatValue value={figure} format={usd} locale="en-US" />
            </Stat>
          ))}
        </div>
      ))}
      {/* A row that goes by the width of what is in it. */}
      <div style={{ display: "flex", gap: 24 }}>
        <Stat data-testid="in-a-row">
          <StatLabel>A</StatLabel>
          <StatValue value={48200} locale="en-US" />
        </Stat>
        <Stat>
          <StatLabel>B</StatLabel>
          <StatValue value={3} />
        </Stat>
      </div>
      <div data-testid="long-words" style={{ width: 150 }}>
        <Stat surface="card">
          <StatLabel>Load</StatLabel>
          <StatValue value={1250} unit="requests per second" locale="en-US" />
          <StatChange value={0.1} from="Donaudampfschifffahrtselektrizitätenhauptbetriebswerk" />
        </Stat>
      </div>
      <div dir="rtl" style={{ width: 300 }}>
        <Stat data-testid="rtl">
          <StatLabel>Orders</StatLabel>
          <StatValue value={12} locale="en-US" />
        </Stat>
      </div>
      <div data-testid="uneven" style={{ width: 640 }}>
        <StatGroup label="Uneven">
          <Stat>
            <StatLabel>Orders</StatLabel>
            <StatValue value={12} />
          </Stat>
          <Stat>
            <StatLabel>Visits</StatLabel>
            <StatValue value={34} />
            <StatChange value={0.1} />
          </Stat>
          <Stat>
            <StatLabel>Returns</StatLabel>
            <StatValue value={5} />
            <StatDetail>Since Monday</StatDetail>
            <StatChange value={0} />
          </Stat>
        </StatGroup>
      </div>
      <div data-testid="group" style={{ width: 640 }}>
        <StatGroup label="Shop" columns={3} lines>
          {["Orders", "Orders for each customer who came back", "Visits", "Returns"].map((name) => (
            <Stat key={name}>
              <StatLabel>{name}</StatLabel>
              <StatValue value={12} />
              <StatChange value={0} />
            </Stat>
          ))}
        </StatGroup>
      </div>
    </main>,
  );
}
