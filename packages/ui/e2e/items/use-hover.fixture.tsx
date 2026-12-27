import { useHover } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  const off = useHover(button);
  const over = useHover(box);
  return (
    <>
      <output data-testid="off">{String(off)}</output>
      <output data-testid="over">{String(over)}</output>
      <p>
        <button ref={button} type="button" disabled>
          Cannot be pressed
        </button>
      </p>
      {!gone && (
        <div ref={box} data-testid="box" style={{ padding: 30, border: "1px solid" }}>
          <button type="button" onClick={() => setGone(true)}>
            Take it away
          </button>
        </div>
      )}
      <p>Elsewhere</p>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
