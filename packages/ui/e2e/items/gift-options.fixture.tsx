import { GiftOptions } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ width: 600 }}>
      <GiftOptions
        wraps={[
          { id: "a", label: "Paper", price: 2, image: <svg viewBox="0 0 10 10" /> },
          { id: "b", label: "Cloth in a colour of the season", price: 6 },
          { id: "c", label: "Box", disabled: true },
        ]}
        suggestions={["Thank you!"]}
        currency="EUR"
        locale="en-IE"
      />
      <p id="after">After</p>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
