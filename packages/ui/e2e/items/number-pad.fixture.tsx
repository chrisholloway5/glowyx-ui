import { NumberPad, NumberPadKey } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [amount, setAmount] = useState("");
  return (
    <div dir="rtl" style={{ display: "grid", gap: 24, width: 288 }}>
      <output>{amount}</output>
      <NumberPad
        size="sm"
        currency="EUR"
        value={amount}
        onValueChange={setAmount}
        presets={[
          { value: 10, label: "Ten" },
          { value: 20, label: "Twenty" },
        ]}
      />
      <NumberPad mode="number" aria-label="Guests">
        <NumberPadKey value="1" className="col-span-2" />
        <NumberPadKey value="2" />
        <NumberPadKey value="delete" className="col-span-3" />
      </NumberPad>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
