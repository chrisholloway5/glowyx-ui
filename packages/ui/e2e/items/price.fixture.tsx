import { Price } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ width: 100 }}>
      <Price value="1249.00" was="1499.00" currency="SEK" locale="sv-SE" />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
