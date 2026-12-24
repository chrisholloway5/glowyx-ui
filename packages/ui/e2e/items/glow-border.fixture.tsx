import { GlowBorder } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const box = (more: CSSProperties = {}): CSSProperties => ({
  position: "relative",
  boxSizing: "border-box",
  maxWidth: 300,
  height: 100,
  margin: 12,
  borderRadius: 20,
  background: "var(--card)",
  ...more,
});

export function Turning() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div style={box()}>
        <button type="button" onClick={() => setPaused(!paused)}>
          {paused ? "Resume motion" : "Pause motion"}
        </button>
        <GlowBorder motion="turn" paused={paused} />
      </div>
      <div style={{ height: 3000 }} />
    </>
  );
}

export function Shapes() {
  return (
    <>
      <div data-testid="framed" style={box({ border: "4px solid gray" })}>
        <GlowBorder />
      </div>
      <div data-testid="clipped" style={box({ border: "4px solid gray", overflow: "hidden" })}>
        <GlowBorder />
      </div>
    </>
  );
}

/** Cuts off what is outside until it is pressed, as a panel does while it opens. */
export function Opening() {
  const [clips, setClips] = useState(true);
  const more = clips ? { overflow: "hidden" } : { height: 160 };
  return (
    <div data-testid="host" style={box({ border: "4px solid gray", ...more })}>
      <button type="button" onClick={() => setClips(false)}>
        Open
      </button>
      <GlowBorder />
    </div>
  );
}

export function Pointed() {
  return (
    <div data-testid="host" style={box({ width: 300, margin: 200 })}>
      <GlowBorder motion="pointer" />
    </div>
  );
}

export function Field() {
  return (
    <>
      <button type="button">Before</button>
      <div data-testid="host" style={box()}>
        <button type="button">Inside</button>
        <GlowBorder showOn="focus" />
      </div>
      <div data-testid="hovered" style={box()}>
        <GlowBorder showOn="hover" />
      </div>
    </>
  );
}

export function Words() {
  return (
    <div style={box({ padding: 12, height: "auto" })}>
      <p data-testid="words" style={{ margin: 0, color: "var(--muted-foreground)", fontSize: 14 }}>
        Words that stand as close to the edge as they do in a small card.
      </p>
      <GlowBorder width={3} halo={0.6} />
    </div>
  );
}
