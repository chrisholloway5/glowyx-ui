import { useState } from "react";
import { createRoot } from "react-dom/client";
import { useWakeLock } from "../../src/hooks/use-wake-lock.js";

function App() {
  const [wanted, setWanted] = useState(false);
  const { active, supported, error } = useWakeLock(wanted);
  return (
    <>
      <button type="button" onClick={() => setWanted(!wanted)}>
        Keep the screen on
      </button>
      <p role="status">
        {`supported ${supported}, active ${active}, ${error?.name ?? "no error"}`}
      </p>
    </>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
