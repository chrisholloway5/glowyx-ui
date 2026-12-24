import { UnitInput, unitSets } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [sent, setSent] = useState("");
  return (
    <form
      style={{ display: "grid", gap: 24, width: 280 }}
      onSubmit={(event) => {
        event.preventDefault();
        setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString());
      }}
    >
      <UnitInput
        aria-label="Height"
        locale="en"
        units={unitSets.length}
        names={["height", "heightUnit"]}
      />
      <UnitInput
        aria-label="Weight"
        locale="en"
        units={unitSets.mass}
        defaultValue={{ amount: 2, unit: "kg" }}
        max={30}
        steppers
      />
      <button type="submit">Send</button>
      <output>{sent}</output>
    </form>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
