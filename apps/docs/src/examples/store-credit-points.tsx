import { StoreCredit } from "glowyx-ui";

export default function StoreCreditPoints() {
  return (
    <StoreCredit
      className="max-w-md"
      variant="rows"
      partial
      label="Points and credit"
      currency="EUR"
      locale="en-IE"
      due="48.00"
      sources={[
        { id: "points", label: "Points", kind: "points", points: 1250, balance: "12.50" },
        { id: "credit", label: "Store credit", balance: "20.00" },
        { id: "usd", label: "Credit from the US shop", balance: "15.00", currency: "USD" },
      ]}
      defaultValue={{ points: "10.00" }}
    />
  );
}
