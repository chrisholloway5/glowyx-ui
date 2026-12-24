import { useHeldKey } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const box = useRef<HTMLDivElement>(null);
  const [changes, setChanges] = useState(0);
  const shift = useHeldKey("shift", { onChange: () => setChanges((before) => before + 1) });
  const space = useHeldKey("space", { target: box });
  return (
    <>
      <output data-testid="shift">{String(shift)}</output>
      <output data-testid="changes">{changes}</output>
      <output data-testid="space">{String(space)}</output>
      <div ref={box}>
        <button type="button">Inside</button>
        <input aria-label="Name" />
      </div>
      <button type="button">Outside</button>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
