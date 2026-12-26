import { StoreCredit, type StoreCreditBalance, StoreCreditCode } from "glowyx-ui";
import { useState } from "react";

const card: StoreCreditBalance = {
  id: "card",
  label: "Gift card",
  kind: "gift-card",
  balance: "50.00",
  last4: "4242",
};

export const Checkout = () => {
  const [sources, setSources] = useState<StoreCreditBalance[]>([
    card,
    { id: "credit", label: "Credit from the return of a winter coat", balance: "1218.90" },
  ]);
  return (
    <form action="/sent" style={{ padding: 16 }}>
      <StoreCredit
        partial
        currency="EUR"
        locale="en-US"
        due="1262.40"
        name="credit"
        sources={sources}
      >
        <StoreCreditCode
          onAdd={(code) =>
            setSources((all) => [...all, { ...card, id: code, last4: code.slice(-4) }])
          }
        />
      </StoreCredit>
    </form>
  );
};

/** The spec sets the clock to a day after the first has run out. */
export const Undated = () => (
  <div style={{ padding: 16 }}>
    <StoreCredit
      currency="EUR"
      locale="en-US"
      due="62.40"
      sources={[
        { ...card, expires: "2027-02-14" },
        { ...card, id: "later", last4: "1111", expires: "2027-02-15" },
      ]}
    />
  </div>
);
