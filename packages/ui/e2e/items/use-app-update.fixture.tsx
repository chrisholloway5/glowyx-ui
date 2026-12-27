import { useAppUpdate } from "glowyx-ui";
import { useState } from "react";

export function Page() {
  const { status, check, apply } = useAppUpdate({ every: 0 });
  const [found, setFound] = useState("");
  return (
    <>
      <button type="button" onClick={async () => setFound(String(await check()))}>
        Check
      </button>
      <button type="button" onClick={apply}>
        Apply
      </button>
      <output>{status}</output>
      <p>{found}</p>
    </>
  );
}
