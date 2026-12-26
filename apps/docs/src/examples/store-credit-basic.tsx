import { StoreCredit } from "glowyx-ui";

export default function StoreCreditBasic() {
  return (
    <StoreCredit
      className="max-w-md"
      currency="EUR"
      locale="en-IE"
      due="62.40"
      sources={[
        { id: "card", label: "Gift card", kind: "gift-card", balance: "50.00", last4: "4242" },
        { id: "returns", label: "Credit from a return", balance: "18.90", expires: "2030-06-30" },
      ]}
      defaultValue={{ returns: "18.90" }}
    />
  );
}
