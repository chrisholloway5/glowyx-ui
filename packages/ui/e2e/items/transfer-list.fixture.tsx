import { TransferList } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((letter) => ({
  value: letter.toLowerCase(),
  label: `Letter ${letter}`,
}));
const many = Array.from({ length: 2000 }, (_, i) => ({ value: `${i + 1}`, label: `Row ${i + 1}` }));

function App() {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <div style={{ width: 640 }}>
        <TransferList aria-label="Letters" items={letters} defaultValue={["a", "z"]} searchable />
      </div>
      <div style={{ width: 300 }}>
        <TransferList aria-label="Narrow" items={letters} height={120} />
      </div>
      <div style={{ width: 640 }}>
        <TransferList aria-label="Many" items={many} />
      </div>
      <div style={{ height: 2000 }} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
