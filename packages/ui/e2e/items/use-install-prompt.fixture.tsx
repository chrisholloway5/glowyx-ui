import { useInstallPrompt } from "glowyx-ui";
import { useState } from "react";

function Offer() {
  const { status, install } = useInstallPrompt();
  return (
    <button type="button" onClick={install}>
      {status}
    </button>
  );
}

/** The hook's code is loaded in both pages. Only one uses it from the start. */
export function Page() {
  return <Offer />;
}

export function Later() {
  const [isThere, setThere] = useState(false);
  return isThere ? (
    <Offer />
  ) : (
    <button type="button" onClick={() => setThere(true)}>
      Show it
    </button>
  );
}
