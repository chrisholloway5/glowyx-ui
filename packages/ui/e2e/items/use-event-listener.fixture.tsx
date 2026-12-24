import { useEventListener } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const [on, setOn] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [turned, setTurned] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  useEventListener("click", () => setClicks(clicks + 1), { enabled: on });
  useEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      setTurned(turned + 1);
    },
    { target: box, passive: false },
  );
  return (
    <div style={{ height: 4000 }}>
      <button type="button" onClick={() => setOn(true)}>
        Count clicks
      </button>
      <p data-testid="clicks">{clicks}</p>
      <div ref={box} data-testid="box" style={{ width: 200, height: 200, background: "silver" }} />
      <p data-testid="turned">{turned}</p>
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
