import { AddressForm, type AddressFormValue, Form } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const found = [
  {
    id: "1",
    label: "Hauptstr. 5, 10115 Berlin",
    address: { line1: "Hauptstr. 5", postalCode: "10115", city: "Berlin", country: "DE" },
  },
  {
    id: "2",
    label: "Hauptstr. 5, 8001 Zürich",
    address: { line1: "Hauptstr. 5", postalCode: "8001", city: "Zürich", country: "CH" },
  },
];

function App() {
  const [address, setAddress] = useState<AddressFormValue>({ name: "Ana Reyes", country: "DE" });
  const [sent, setSent] = useState("");
  return (
    <div style={{ padding: 16 }}>
      <Form
        onSubmit={(event) => {
          event.preventDefault();
          setSent(new URLSearchParams([...new FormData(event.currentTarget)] as never).toString());
        }}
      >
        <AddressForm
          legend="Delivery address"
          locale="en"
          name="to"
          value={address}
          onValueChange={setAddress}
          countries={["DE", "CH", "US", "CA", "JP"]}
          onLookup={async () => found}
        />
        <button type="submit" style={{ alignSelf: "flex-start" }}>
          Send
        </button>
      </Form>
      <button
        type="button"
        // As a browser does it that fills in an address while the focus is in one of its fields.
        onClick={() => setAddress((last) => ({ ...last, country: "US" }))}
      >
        America
      </button>
      <output>{sent}</output>
      <pre>{JSON.stringify(address)}</pre>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
