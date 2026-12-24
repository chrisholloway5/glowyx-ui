import {
  MoneyProvider,
  OrderSummary,
  OrderSummaryHeader,
  OrderSummaryRow,
  OrderSummaryRows,
  OrderSummaryTotal,
} from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [isPending, setPending] = useState(true);
  return (
    <MoneyProvider currency="EUR" locale="en-IE">
      <OrderSummary total="59.00" collapsible="phone">
        <OrderSummaryHeader />
        <OrderSummaryRows>
          <OrderSummaryRow label="3 items" value="59.00" />
          <OrderSummaryRow label="Delivery" pending={isPending} value={0} free />
        </OrderSummaryRows>
        <OrderSummaryTotal />
      </OrderSummary>
      <button type="button" onClick={() => setPending(false)}>
        Give the address
      </button>
    </MoneyProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
