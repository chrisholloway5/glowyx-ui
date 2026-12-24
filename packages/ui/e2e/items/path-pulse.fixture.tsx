import type { CSSProperties } from "react";
import { createRoot } from "react-dom/client";
import { pathMask, pulseCss } from "../../src/lib/path-pulse.js";

const level = pathMask(["M0 10H100"], 100, 20, 2);
const upright = pathMask(["M10 0V100"], 20, 100, 2);

const shown = (style: Record<string, string>) => style as CSSProperties;
const box = { position: "relative", margin: 10, "--glowyx-path-pulse-duration": "2s" };

/** A line in a stretched box, with a light on it in each direction. */
function Box({ id, axis, back }: { id: string; axis: "x" | "y"; back?: boolean }) {
  const size = axis === "x" ? { width: 600, height: 100 } : { width: 100, height: 600 };
  return (
    <div
      data-glowyx-test=""
      data-testid={id}
      style={{ ...box, ...size, float: "left" } as CSSProperties}
    >
      <div
        data-pulse-lane={axis}
        data-pulse-back={back ? "" : undefined}
        style={shown({
          "--glowyx-path-pulse-lines": axis === "x" ? level : upright,
          "--glowyx-path-pulse-1": "rgb(0 0 255)",
          "--glowyx-path-pulse-2": "rgb(255 0 0)",
        })}
      >
        <div data-pulse-light="" />
      </div>
    </div>
  );
}

function App() {
  return (
    <>
      <style>{pulseCss("[data-glowyx-test]")}</style>
      <div
        data-glowyx-test=""
        data-testid="rest"
        style={{ ...box, width: 600, height: 100 } as CSSProperties}
      >
        <div
          data-pulse-rest=""
          style={shown({ "--glowyx-path-pulse-lines": level, "--glowyx-path-pulse-line": "#000" })}
        />
      </div>
      <Box id="end" axis="x" />
      <Box id="start" axis="x" back />
      <div style={{ clear: "both" }} />
      <Box id="down" axis="y" />
      <Box id="up" axis="y" back />
      <div
        data-glowyx-test=""
        data-testid="none"
        style={{ ...box, width: 600, height: 100, clear: "both" } as CSSProperties}
      >
        <div
          data-pulse-rest=""
          style={shown({
            "--glowyx-path-pulse-lines": pathMask([], 9, 9, 1),
            "--glowyx-path-pulse-line": "#000",
          })}
        />
      </div>
      <div
        data-glowyx-test=""
        data-testid="unmeasured"
        style={{ ...box, width: 600, height: 100 } as CSSProperties}
      >
        <div data-pulse-rest="" style={shown({ "--glowyx-path-pulse-line": "#000" })} />
        <div data-pulse-lane="x">
          <div data-pulse-light="" />
        </div>
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
