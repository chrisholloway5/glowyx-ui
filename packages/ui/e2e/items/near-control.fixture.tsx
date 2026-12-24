import { createRoot } from "react-dom/client";
import { nearControl } from "../../src/lib/near-control.js";

const Swap = ({ children }: { children: string }) => <span data-swap="">{children}</span>;
const padded = { padding: 30 };

function App() {
  return (
    <>
      <style>{nearControl("[data-swap]", "letter-spacing:3px")}</style>
      <button type="button" style={padded}>
        <Swap>Order</Swap>
      </button>
      <a href="#menu" style={{ display: "inline-block", ...padded }}>
        <Swap>Menu</Swap>
      </a>
      <button type="button" disabled style={padded}>
        <Swap>Sold out</Swap>
      </button>
      <p style={padded}>
        <Swap>Open until ten</Swap>
      </p>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
