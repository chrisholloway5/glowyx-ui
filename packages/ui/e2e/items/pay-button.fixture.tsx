import { PayButton } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [paid, setPaid] = useState(0);
  const pay = () => {
    setPaid((times) => times + 1);
    return new Promise<void>((resolve) => setTimeout(resolve, 400));
  };
  return (
    <div>
      <p data-testid="paid">{paid}</p>
      <PayButton amount="64.90" currency="EUR" locale="en-IE" onPay={pay} />
      <div style={{ width: 160 }}>
        <PayButton
          amount="1064.90"
          currency="EUR"
          locale="en-IE"
          labels={{ pay: (total) => `Order now and pay ${total} by bank transfer` }}
        />
      </div>
      <PayButton
        amount="251.50"
        currency="EUR"
        locale="en-IE"
        labels={{ pay: (total) => `Place order, ${total}` }}
      />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
