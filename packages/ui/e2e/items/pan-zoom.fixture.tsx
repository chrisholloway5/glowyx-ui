import {
  PanZoom,
  PanZoomContent,
  PanZoomControls,
  PanZoomMinimap,
  type PanZoomProps,
} from "glowyx-ui";
import { useState } from "react";

const place = { position: "absolute", width: 20, height: 20 } as const;

/** Half as high as wide, with a link, a pin that points to a quarter along and half down, and a dot at three quarters. */
function Drawing() {
  return (
    <PanZoomContent width={800} height={400} data-testid="content">
      <svg viewBox="0 0 800 400" aria-hidden="true">
        <path d="M0 0H800V400H0z" fill="tan" />
        <g data-fixed-size="" data-testid="dot">
          <circle cx="600" cy="300" r="10" fill="navy" />
        </g>
      </svg>
      <a href="#kitchen" style={{ position: "absolute", left: "45%", top: "40%", color: "black" }}>
        Kitchen
      </a>
      <span
        data-fixed-size=""
        data-testid="pin"
        style={{
          ...place,
          left: "25%",
          top: "50%",
          margin: "-20px 0 0 -10px",
          transformOrigin: "bottom",
          background: "navy",
        }}
      />
    </PanZoomContent>
  );
}

function Frame(props: Partial<PanZoomProps>) {
  return (
    <PanZoom label="Plan" locale="en-US" {...props}>
      <Drawing />
      <PanZoomControls />
      <PanZoomMinimap />
    </PanZoom>
  );
}

export function Plan() {
  return (
    <main style={{ padding: 10, height: 2400 }}>
      <Frame />
      <p>Below it</p>
    </main>
  );
}

export function Low() {
  return <Frame style={{ height: 176 }} />;
}

/** Between a heading and the lower edge of an app. */
export function Rest() {
  return (
    <div data-testid="app" style={{ display: "flex", flexDirection: "column", height: 420 }}>
      <p style={{ margin: 0, height: 40 }}>Plan</p>
      <Frame style={{ flex: "1 1 0" }} />
    </div>
  );
}

export function Closed() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <div hidden={!isOpen}>
        <Frame />
      </div>
    </>
  );
}

/** Larger than the page, at its own size. */
export function Actual() {
  return (
    <PanZoom label="Plan" locale="en-US" actualSize>
      <PanZoomContent width={2000} height={1000} data-testid="content">
        <div style={{ height: "100%", background: "tan" }} />
      </PanZoomContent>
      <PanZoomControls />
    </PanZoom>
  );
}
