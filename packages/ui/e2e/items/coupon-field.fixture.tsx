import { type CouponCode, CouponField } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [codes, setCodes] = useState<CouponCode[]>([]);
  const [sent, setSent] = useState(0);
  return (
    <form
      style={{ width: 300 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent((count) => count + 1);
      }}
    >
      <CouponField
        currency="EUR"
        locale="en-IE"
        maxCodes={1}
        codes={codes}
        onApply={async (code) => {
          await new Promise((resolve) => setTimeout(resolve, 500));
          if (code !== "SPRING") return { error: "Expired on 3 May." };
          setCodes([{ code, label: "10% off", saving: "9.80" }]);
        }}
        onRemove={() => setCodes([])}
      />
      <output>{sent}</output>
      <button type="submit">Pay</button>
    </form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
