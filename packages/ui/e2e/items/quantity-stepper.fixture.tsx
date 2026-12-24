import { QuantityStepper } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ display: "grid", gap: 24, justifyItems: "end", width: 320 }}>
      <QuantityStepper itemName="Cup" max={99} defaultValue={9} />
      <QuantityStepper itemName="Plate" collapsed="zero" />
      <QuantityStepper itemName="Bowl" orientation="vertical" defaultValue={9} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
