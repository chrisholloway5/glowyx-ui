import { PriceTiers } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const tiers = [
  { upTo: 9, unitAmount: 12 },
  { upTo: 49, unitAmount: 10 },
  { upTo: null, unitAmount: 9 },
];

function App() {
  const [quantity, setQuantity] = useState(3);
  return (
    <div style={{ width: 420 }}>
      <output>{quantity}</output>
      <PriceTiers
        currency="EUR"
        locale="en-IE"
        tiers={tiers}
        quantity={quantity}
        onQuantityChange={setQuantity}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
