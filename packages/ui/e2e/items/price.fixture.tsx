import { Price, PriceUnit } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div>
      <div style={{ width: 100 }}>
        <Price value="1249.00" was="1499.00" currency="SEK" locale="sv-SE" />
      </div>
      <div dir="rtl">
        <PriceUnit value="2.40" per={100} unit="gram" currency="EUR" locale="en-IE" />
      </div>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
