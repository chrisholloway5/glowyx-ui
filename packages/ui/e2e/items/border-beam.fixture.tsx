import { BorderBeam, Button } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const card: CSSProperties = {
  position: "relative",
  boxSizing: "border-box",
  border: "1px solid var(--border)",
  borderRadius: 20,
  background: "var(--card)",
};

/** A card as wide as the page lets it be, so that a resize gives the light another way round. */
export function Plan() {
  const [paused, setPaused] = useState(false);
  return (
    <main style={{ padding: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <div style={{ ...card, display: "flex", flexDirection: "column", gap: 20, padding: 20 }}>
        <p style={{ margin: 0 }}>Team plan</p>
        <Button onClick={() => document.body.setAttribute("data-chosen", "")}>Choose</Button>
        <BorderBeam paused={paused} />
      </div>
    </main>
  );
}

const shapes: Record<string, CSSProperties> = {
  card: { width: 420, height: 122 },
  tall: { width: 170, height: 240 },
  circle: { width: 104, height: 104, borderRadius: "50%" },
  pill: { width: 100, height: 40, borderRadius: 9999 },
  corners: { width: 240, height: 160, borderRadius: "48px 0 24px 8px" },
  strip: { width: 640, height: 44 },
  uneven: { width: 300, height: 120, borderWidth: "1px 6px 3px 12px" },
  clipped: { width: 300, height: 120, overflow: "hidden" },
  framed: {
    width: 300,
    height: 160,
    borderWidth: "6px 24px 12px 18px",
    borderRadius: 40,
    overflow: "hidden",
  },
};
/** The shape inside that border. It has corners of its own, as WebKit finds an element in corners that its host cuts off. */
const inside: CSSProperties = {
  position: "absolute",
  inset: 0,
  borderRadius: "22px 16px 16px 22px / 34px 34px 28px 28px",
};
export function Shapes() {
  return (
    <main style={{ display: "flex", flexWrap: "wrap", gap: 40, padding: 40 }}>
      {Object.entries(shapes).map(([name, style]) => (
        <div key={name} data-testid={name} style={{ ...card, ...style }}>
          {name === "framed" && <span data-testid="inside" style={inside} />}
          <BorderBeam />
        </div>
      ))}
    </main>
  );
}

/** The card that the design's contrast table was read from. The words' box stays clear of the lit line. */
export function Lit() {
  return (
    <main style={{ padding: 40 }}>
      <div style={{ ...card, width: 420, height: 122, padding: 8 }}>
        <div data-testid="words" style={{ height: "100%" }} />
        <BorderBeam />
      </div>
    </main>
  );
}

/** The longest light on a tile much smaller than it, with ordinary text close to the edge. */
export function Tile() {
  return (
    <main style={{ padding: 40 }}>
      <div style={{ ...card, width: 160, height: 100, padding: 12, borderRadius: 14 }}>
        <div data-testid="words" style={{ height: "100%" }} />
        <BorderBeam length={620} />
      </div>
    </main>
  );
}

/** A beam that is mounted in a closed panel. */
export function Closed() {
  const [open, setOpen] = useState(false);
  return (
    <main style={{ padding: 40 }}>
      <button type="button" onClick={() => setOpen(!open)}>
        Details
      </button>
      <div style={{ display: open ? "block" : "none" }}>
        <div style={{ ...card, height: 120 }}>
          <BorderBeam />
        </div>
      </div>
    </main>
  );
}
