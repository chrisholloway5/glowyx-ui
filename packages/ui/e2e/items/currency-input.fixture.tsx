import { CurrencyInput } from "glowyx-ui";
import { createRoot } from "react-dom/client";

createRoot(document.getElementById("root") as HTMLElement).render(
  <form aria-label="Transfer" style={{ width: 340, padding: 20 }}>
    <CurrencyInput
      aria-label="Amount"
      name="amount"
      locale="en-US"
      currencies={["EUR", "USD", "JPY"]}
      currencyName="currency"
      defaultValue="1234567.50"
      max="5000000"
    />
    <button type="submit">Send</button>
  </form>,
);
