import { DirectionProvider, ModelSettings } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function App() {
  const [value, setValue] = useState<Record<string, unknown>>({});
  return (
    <form style={{ width: 360 }} onSubmit={() => document.body.append("sent")}>
      <ModelSettings
        locale="en-US"
        value={value}
        onValueChange={setValue}
        settings={[
          {
            id: "temperature",
            label: "Temperature",
            description: "Low is steady.",
            type: "range",
            min: 0,
            max: 2,
            step: 0.1,
            default: 0.5,
          },
          { id: "seed", label: "Seed", type: "number", min: 0, max: 999 },
          { id: "stop", label: "Stop at", type: "words" },
        ]}
      />
      <output>{JSON.stringify(value)}</output>
    </form>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <DirectionProvider direction={document.documentElement.dir === "rtl" ? "rtl" : "ltr"}>
    <App />
  </DirectionProvider>,
);
