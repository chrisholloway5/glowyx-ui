import { OrderCard, OrderCardActions, OrderCardHeader, OrderCardItems } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const names = ["Shirt", "Bowl", "Lamp", "Mug", "Chair", "Fern"];

function App() {
  return (
    <>
      {[320, 460, 600, 900].map((width) => (
        <div key={width} id={`w${width}`} style={{ width, marginBottom: 24 }}>
          <OrderCard
            number="4711-0815-20261224-ABCDEFGHIJKLMNOPQRSTUVWXYZ-000001"
            status={{ label: "Arrives Tuesday", tone: "info" }}
            placedAt="2026-12-18"
            total="1234.50"
            currency="EUR"
            locale="en-IE"
            href={`#order-${width}`}
            variant="row"
          >
            <OrderCardHeader />
            <OrderCardItems items={names.map((name) => ({ name }))} />
            <OrderCardActions
              actions={[
                { label: "Track parcel", href: "#track" },
                { label: "Order all of these things once more, as they were" },
              ]}
            />
          </OrderCard>
        </div>
      ))}
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
