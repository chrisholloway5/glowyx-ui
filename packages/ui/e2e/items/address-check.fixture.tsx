import { AddressCheck } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const typed = {
  line1: "21 Mill Lane",
  city: "London",
  postalCode: "NW6 1NA",
  country: "GB",
};

function App() {
  const [isChecked, setChecked] = useState(false);
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ padding: 16 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get("address")));
      }}
    >
      <button type="button" onClick={() => setChecked(true)}>
        Continue
      </button>
      {isChecked && (
        <AddressCheck
          autoFocus
          required
          name="address"
          entered={typed}
          suggested={{ ...typed, line1: "Flat 4", line2: "21 Mill Lane", postalCode: "NW6 1NB" }}
          from="GB"
        />
      )}
      <button type="submit">Send</button>
      <output>{sent}</output>
    </form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
