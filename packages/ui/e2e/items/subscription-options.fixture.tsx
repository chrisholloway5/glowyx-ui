import { SubscriptionOptions } from "glowyx-ui";
import { createRoot } from "react-dom/client";

function App() {
  return (
    <div style={{ width: 380 }}>
      <SubscriptionOptions
        currency="EUR"
        locale="en-IE"
        once={{ price: 20 }}
        regular={{
          price: 17,
          intervals: [
            { value: "2w", label: "other week" },
            { value: "1m", label: "month" },
          ],
          terms: "Pause or stop whenever you like.",
        }}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
