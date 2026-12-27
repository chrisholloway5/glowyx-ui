import { AccessGate, AccessProvider, Checkbox, NumberField, Slider } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Gates() {
  const [sent, setSent] = useState(0);
  return (
    <AccessProvider check={() => "Only owners can do this"}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSent((count) => count + 1);
        }}
      >
        <input aria-label="Name" />
        <AccessGate can="save" refused="disable">
          <button type="submit">Save</button>
        </AccessGate>
      </form>
      <output>{sent}</output>
      <AccessGate can="save" refused="disable">
        <textarea aria-label="Text" defaultValue="Ana" />
      </AccessGate>
      <AccessGate can="save" refused="disable">
        <NumberField aria-label="Days" defaultValue={3} />
      </AccessGate>
      <AccessGate can="save" refused="disable">
        <select aria-label="Pick" defaultValue="b">
          <option>a</option>
          <option>b</option>
          <option>c</option>
        </select>
      </AccessGate>
      <AccessGate can="save" refused="disable">
        <Slider aria-label="Level" defaultValue={40} className="w-64" />
      </AccessGate>
      <label>
        <AccessGate can="save" refused="disable">
          <Checkbox />
        </AccessGate>
        Tick
      </label>
    </AccessProvider>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Gates />);
