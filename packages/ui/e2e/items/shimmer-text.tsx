import { ShimmerText } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

export function Status() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <p>
        <ShimmerText paused={paused}>Working on it</ShimmerText>
      </p>
      <p>
        <span data-plain="" style={{ color: "var(--muted-foreground)" }}>
          Working on it
        </span>
      </p>
    </>
  );
}

/**
 * The light itself, as a box of whole pixels. `worstContrast` hides words with a transparent
 * `color`, and the gradient rests in `currentColor`, so the box keeps its colour by a stronger rule.
 */
export function Bar() {
  return (
    <>
      <style>{"#bar{color:var(--muted-foreground)!important}"}</style>
      <ShimmerText
        id="bar"
        style={{
          display: "block",
          width: 400,
          height: 40,
          margin: 0,
          padding: 0,
          backgroundClip: "border-box",
          WebkitBackgroundClip: "border-box",
        }}
      >
        x
      </ShimmerText>
    </>
  );
}

const line: CSSProperties = {
  width: "max-content",
  margin: 40,
  whiteSpace: "nowrap",
  fontSize: 64,
  lineHeight: 1,
};

/** The same black words, once as a whole paragraph in the effect and once plain. */
export function Tails() {
  return (
    <div style={{ background: "white", color: "black" }}>
      <div data-line="" style={line}>
        <ShimmerText render={<p />} colors={["black"]} style={{ marginBlock: 0, color: "black" }}>
          jumpy gig <em>f</em>
        </ShimmerText>
      </div>
      <div data-line="" style={line}>
        jumpy gig <em>f</em>
      </div>
    </div>
  );
}

export function Unlit() {
  return (
    <p>
      <ShimmerText duration={0}>Working on it</ShimmerText>
    </p>
  );
}
