import { BundlePicker, BundlePickerItem, BundlePickerTotal } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [size, setSize] = useState("");
  const [added, setAdded] = useState("");
  return (
    // It takes the room there is, also where a row or a column of the page doesn't stretch it.
    <div style={{ width: 300, display: "flex", flexDirection: "column", alignItems: "start" }}>
      <BundlePicker currency="EUR" locale="en-IE" defaultValue={["b", "c", "d", "e"]}>
        <BundlePickerItem value="a" name="Lamp" price="40.00" required />
        <BundlePickerItem value="b" name="Bulb" price="6.00" href="#bulb" />
        <BundlePickerItem value="c" name="Shade" price="18.00" missing={size === ""}>
          <select aria-label="Shade size" value={size} onChange={(e) => setSize(e.target.value)}>
            <option value="">Size</option>
            <option value="s">Small</option>
          </select>
        </BundlePickerItem>
        <BundlePickerItem value="d" name="Cable" price="9.00" />
        <BundlePickerItem value="e" name="Dimmer" price="21.00" />
        <BundlePickerTotal onAdd={(ids) => setAdded(ids.join(" "))} />
      </BundlePicker>
      <output>{added}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
