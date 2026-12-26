// Meters of the levels that meter.spec.ts measures, in a card of 300 pixels.
import { createRoot } from "react-dom/client";
import { Meter, MeterLabel, MeterValue } from "../../src/components/ui/meter.js";

function App() {
  return (
    <main style={{ width: 300 }}>
      <Meter value={1} max={100_000}>
        <MeterLabel>Trace</MeterLabel>
        <MeterValue />
      </Meter>
      <Meter value={0}>
        <MeterLabel>Nothing</MeterLabel>
        <MeterValue />
      </Meter>
      <Meter value={null}>
        <MeterLabel>Unknown</MeterLabel>
        <MeterValue />
      </Meter>
      <Meter value={50} marks={[0, 50, 100]}>
        <MeterLabel>Half</MeterLabel>
        <MeterValue />
      </Meter>
      {(["sm", "md", "lg"] as const).map((size) => (
        <Meter key={size} value={100} track="segments" size={size}>
          <MeterLabel>{`Pieces ${size}`}</MeterLabel>
        </Meter>
      ))}
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
