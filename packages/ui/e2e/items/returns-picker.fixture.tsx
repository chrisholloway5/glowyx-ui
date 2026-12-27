import { Form, ReturnsPicker, ReturnsPickerSummary } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const image = <svg aria-hidden="true" viewBox="0 0 1 1" />;
const items = [
  { id: "mug", name: "Stoneware mug", quantity: 4, price: "18.00", image },
  { id: "shirt", name: "Linen shirt", quantity: 1, price: "49.00", image },
];
const reasons = [
  { value: "size", label: "Wrong size" },
  { value: "damaged", label: "Damaged", photo: "required" as const },
];

function App() {
  const [sent, setSent] = useState("");
  return (
    <Form
      aria-label="Return"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSent(
          [...data]
            .map(([name, value]) => `${name}=${typeof value === "string" ? value : value.name}`)
            .join(" "),
        );
      }}
    >
      <ReturnsPicker
        items={items}
        reasons={reasons}
        reasonRequired
        required
        name="r"
        currency="EUR"
        locale="en-IE"
      >
        <ReturnsPickerSummary total="18.00">
          <button type="submit">Send</button>
        </ReturnsPickerSummary>
      </ReturnsPicker>
      <output>{sent}</output>
    </Form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
