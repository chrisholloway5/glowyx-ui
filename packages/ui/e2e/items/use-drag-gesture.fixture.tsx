import { useDragGesture, usePointerDrag } from "glowyx-ui";
import { type ReactNode, useRef, useState } from "react";
import { createRoot } from "react-dom/client";

const flower =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='60' height='60'%3E%3Ccircle cx='30' cy='30' r='25'/%3E%3C/svg%3E";

function Area({ axis, children }: { axis: "x" | "y" | "both"; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [calls, setCalls] = useState("");
  const [at, setAt] = useState("");
  const [off, setOff] = useState(false);
  useDragGesture(ref, {
    axis,
    disabled: off,
    onStart: () => setCalls((all) => `${all} start`),
    onMove: ({ dx, dy }) => setAt(`${Math.round(dx)} ${Math.round(dy)}`),
    onEnd: ({ dx, dy, vx, canceled }) => {
      setAt(`${Math.round(dx)} ${Math.round(dy)} ${vx > 0 ? "right" : vx < 0 ? "left" : "still"}`);
      setCalls((all) => `${all} ${canceled ? "canceled" : "end"}`);
    },
  });
  return (
    <section style={{ display: "flex", gap: 20 }}>
      <div
        ref={ref}
        data-testid={axis}
        style={{ width: 300, height: 120, background: "#eee", touchAction: "manipulation" }}
      >
        {children}
      </div>
      <output data-testid={`${axis}-calls`}>{calls}</output>
      <output data-testid={`${axis}-at`}>{at}</output>
      <button type="button" onClick={() => setOff(!off)}>
        Switch {axis}
      </button>
    </section>
  );
}

function Level() {
  const drag = usePointerDrag({ axis: "x", onMove: () => {} });
  return (
    <div {...drag} data-testid="level" style={{ ...drag.style, height: 20, background: "#ccc" }} />
  );
}

/** The knob of a slider: more border than anything else. */
function Knob() {
  const ref = useRef<HTMLDivElement>(null);
  const [drags, setDrags] = useState(0);
  useDragGesture(ref, { onMove: () => {}, onEnd: () => setDrags((last) => last + 1) });
  return (
    <div
      ref={ref}
      data-testid="knob"
      style={{ boxSizing: "border-box", width: 24, height: 24, border: "8px solid" }}
    >
      {drags}
    </div>
  );
}

function Page() {
  const [clicks, setClicks] = useState(0);
  const [opened, setOpened] = useState(0);
  return (
    <main style={{ height: 2000 }}>
      <Area axis="x">
        {/* biome-ignore lint/a11y/useValidAnchor: the page of a fixture has no address to go to */}
        <a
          href="#oven"
          style={{ display: "block", height: 20 }}
          onClick={(event) => {
            event.preventDefault();
            setOpened(opened + 1);
          }}
        >
          Opened {opened}
        </a>
        <img src={flower} alt="A flower" width={60} height={60} style={{ display: "inline" }} />
        <button type="button" onClick={() => setClicks(clicks + 1)}>
          Pressed {clicks}
        </button>
        <span>Some words to mark</span>
        <Level />
      </Area>
      <Area axis="y">
        <input defaultValue="Text in a field" style={{ width: 200, height: 20 }} />
      </Area>
      <Area axis="both" />
      <Knob />
    </main>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(<Page />);
