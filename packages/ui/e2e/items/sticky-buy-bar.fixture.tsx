import { StickyBuyBar } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const target = useRef<HTMLDivElement>(null);
  const footer = useRef<HTMLElement>(null);
  return (
    <>
      <div style={{ height: 900 }}>Pictures</div>
      <div ref={target}>
        <button type="button">Add to cart</button>
      </div>
      <StickyBuyBar
        target={target}
        endRef={footer}
        product={{
          name: "Linen shirt with a rather long name",
          detail: "Blue, M",
          price: "€48.00",
        }}
        action={<button type="button">Buy now</button>}
      />
      <div style={{ height: 2000 }}>Words</div>
      <a href="#low">A link low in the page</a>
      <div style={{ height: 1000 }}>More words</div>
      <footer ref={footer}>
        <a href="#terms">Terms</a>
      </footer>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
