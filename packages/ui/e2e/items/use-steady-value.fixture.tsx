import { useSteadyValue } from "glowyx-ui";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [draws, setDraws] = useState(0);
  const [runs, setRuns] = useState(0);
  const value = useSteadyValue({ when: new Date(0), tags: new Set(["a"]) });
  useEffect(() => {
    if (value) setRuns((before) => before + 1);
  }, [value]);
  return (
    <>
      <button type="button" onClick={() => setDraws(draws + 1)}>
        Draw
      </button>
      <output data-testid="draws">{draws}</output>
      <output data-testid="runs">{runs}</output>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
