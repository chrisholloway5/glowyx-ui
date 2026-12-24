import {
  CartLine,
  CartLineActions,
  CartLineImage,
  CartLineOption,
  CartLineOptions,
  CartLinePrice,
  CartLineQuantity,
  CartLineRemove,
  CartLineTitle,
  MoneyProvider,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Line({ name }: { name: string }) {
  const [isRemoved, setRemoved] = useState(false);
  return (
    <CartLine
      name={name}
      quantity={2}
      status={isRemoved ? "removed" : "default"}
      onRestore={() => setRemoved(false)}
    >
      <CartLineImage />
      <CartLineTitle />
      <CartLineOptions>
        <CartLineOption label="Colour" value="Washed blue" />
        <CartLineOption label="Size" value="M" />
      </CartLineOptions>
      <CartLineQuantity />
      <CartLinePrice value="98.00" each="49.00" />
      <CartLineActions>
        <CartLineRemove onRemove={() => setRemoved(true)} />
      </CartLineActions>
    </CartLine>
  );
}

function App() {
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <ul style={{ padding: 0, margin: 0 }}>
        <Line name="Linen shirt" />
        <Line name="Donaudampfschifffahrtsgesellschaftskapitaen" />
        <CartLine density="compact" name="Kapitaensmuetzenschachtel" quantity={3}>
          <CartLineImage />
          <CartLineTitle />
          <CartLineOptions>
            <CartLineOption label="Donaudampfschifffahrtsgesellschaftskapitaen" value="M" />
          </CartLineOptions>
          <CartLineQuantity />
          <CartLinePrice value="1234567.89" each="411522.63" />
          <CartLineRemove />
        </CartLine>
      </ul>
    </MoneyProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
