import { OTPField } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Checked() {
  const [tries, setTries] = useState<string[]>([]);
  return (
    <>
      <OTPField
        aria-label="Checked"
        aria-invalid={tries.length > 0}
        onValueComplete={(code) => setTries((before) => [...before, code])}
      />
      <output>{tries.join(" ")}</output>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <main>
    <Checked />
    <OTPField aria-label="Large" size="lg" groups={[3, 3]} />
    <OTPField aria-label="Eight" length={8} variant="joined" />
  </main>,
);
