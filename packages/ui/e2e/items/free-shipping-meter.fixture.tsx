import { FreeShippingMeter } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const sets = [[50, 80], [50, 60], [10, 20, 30, 100], [30, 40, 45, 90, 100], [100]];

function App() {
  const [value, setValue] = useState(5);
  return (
    <div>
      <button type="button" onClick={() => setValue(value + 50)}>
        More
      </button>
      <FreeShippingMeter value={value} goal={50} currency="EUR" locale="en-IE" id="one" />
      {[260, 330, 500].flatMap((width) =>
        sets.map((set) => (
          <div key={`${width} ${set}`} data-line="" style={{ width, marginTop: 24 }}>
            <FreeShippingMeter
              variant="steps"
              value={5}
              goals={set.map((at) => ({ at, label: "a free bag of coffee" }))}
              currency="EUR"
              locale="en-IE"
            />
          </div>
        )),
      )}
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
