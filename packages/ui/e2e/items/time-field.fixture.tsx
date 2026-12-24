// A time with AM and PM, whose value stands beside it.
import { TimeField } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [time, setTime] = useState<string | null>(null);
  return (
    <main>
      <TimeField aria-label="Time" locale="en-US" value={time} onValueChange={setTime} />
      <output>{time}</output>
      <button type="button">Next</button>
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
