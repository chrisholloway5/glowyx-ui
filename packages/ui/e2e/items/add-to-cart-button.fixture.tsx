import { AddToCartButton } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Counted() {
  const [adds, setAdds] = useState(0);
  return (
    <div>
      <AddToCartButton
        itemName="Cup"
        onAdd={() => {
          setAdds((count) => count + 1);
          return new Promise((resolve) => setTimeout(resolve, 400));
        }}
      />
      <output>{adds}</output>
    </div>
  );
}

function Stepping({ itemName, fullWidth }: { itemName: string; fullWidth?: boolean }) {
  const [quantity, setQuantity] = useState(0);
  return (
    <AddToCartButton
      itemName={itemName}
      fullWidth={fullWidth}
      quantity={quantity}
      onQuantityChange={setQuantity}
    />
  );
}

function App() {
  return (
    <div style={{ display: "grid", gap: 24, justifyItems: "start", width: 300 }}>
      <Counted />
      <Stepping itemName="Plate" />
      <Stepping itemName="Bowl" fullWidth />
      <AddToCartButton
        itemName="Hat"
        labels={{ add: "Donaudampfschifffahrtsgesellschaftskapitaen" }}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
