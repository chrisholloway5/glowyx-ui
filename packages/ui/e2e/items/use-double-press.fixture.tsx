import { useDoublePress } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [single, setSingle] = useState(0);
  const [double, setDouble] = useState(0);
  const press = useDoublePress({
    onPress: () => setSingle((before) => before + 1),
    onDouble: () => setDouble((before) => before + 1),
    wait: true,
  });
  return (
    <>
      <button type="button" {...press} style={{ ...press.style, padding: 30 }}>
        Report
      </button>
      <div {...press} style={{ ...press.style, padding: 30 }}>
        <label>
          <input type="checkbox" /> Print it
        </label>
      </div>
      <output data-testid="single">{single}</output>
      <output data-testid="double">{double}</output>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
