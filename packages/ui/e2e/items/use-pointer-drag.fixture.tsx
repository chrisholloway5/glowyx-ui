import { usePointerDrag } from "glowyx-ui";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const flower =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Ccircle cx='50' cy='50' r='40'/%3E%3C/svg%3E";

function Area({ name, axis }: { name: string; axis: "x" | "both" }) {
  const [at, setAt] = useState("");
  const [calls, setCalls] = useState("");
  const range = useRef<HTMLInputElement>(null);
  const dragProps = usePointerDrag({
    axis,
    onStart: () => {
      setCalls("start");
      range.current?.focus({ preventScroll: true });
    },
    onMove: ({ x, y }) => setAt(`${x.toFixed(2)} ${y.toFixed(2)}`),
    onEnd: ({ canceled }) => setCalls((before) => `${before} ${canceled ? "canceled" : "end"}`),
  });
  return (
    <div style={{ display: "flex" }}>
      <div
        {...dragProps}
        data-testid={name}
        style={{ ...dragProps.style, position: "relative", width: 200, height: 100 }}
      >
        {/* A browser drags a picture away by itself. */}
        <img src={flower} alt="A flower" width={100} height={100} />
        Some words to mark
        <input ref={range} type="range" aria-label={name} className="glowyx sr-only" />
      </div>
      {/* A frame swallows the pointer from whoever listens on the document. */}
      <iframe
        title={`Beside ${name}`}
        srcDoc="<p>A frame</p>"
        style={{ width: 150, height: 100, border: 0 }}
      />
      <output data-testid={`${name}-at`}>{at}</output>
      <output data-testid={`${name}-calls`}>{calls}</output>
    </div>
  );
}

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div style={{ height: 3000 }}>
      <Area name="both" axis="both" />
      <Area name="sideways" axis="x" />
    </div>,
  );
