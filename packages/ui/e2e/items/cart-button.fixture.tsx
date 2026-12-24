import { Button, CartButton } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [count, setCount] = useState(1);
  return (
    <div>
      <Button onClick={() => setCount(count * 11)}>More</Button>
      <CartButton count={count} labels={{ name: () => "Icon" }} />
      <CartButton count={count} shape="label" labels={{ name: () => "Label" }} />
      {[240, 600].map((width) => (
        <header key={width} style={{ containerType: "inline-size", width }}>
          <CartButton count={3} total="147.00" currency="EUR" locale="en-IE" />
        </header>
      ))}
      <CartButton floating count={3} labels={{ name: () => "Floating" }} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
