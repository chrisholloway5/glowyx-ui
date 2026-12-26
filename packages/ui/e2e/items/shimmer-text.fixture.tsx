import { Badge, Kbd, ShimmerText } from "glowyx-ui";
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

const fitted: Record<string, CSSProperties> = {
  float: { float: "left" },
  "inline-block": { display: "inline-block" },
  "fit-content": { width: "fit-content" },
  "flex item": {},
};

/** Boxes that are as wide as their words, and the same words in the middle of a line, each in the effect and plain. */
export function Fitted() {
  const words = "Working on it now";
  return (
    <>
      {Object.entries(fitted).map(([box, style]) => (
        <div key={box} style={{ display: box === "flex item" ? "flex" : "flow-root" }}>
          <div data-box={box} style={style}>
            <ShimmerText>{words}</ShimmerText>
          </div>
          <div data-box={box} style={style}>
            <ShimmerText className="mx-0 px-0">{words}</ShimmerText>
          </div>
          <div data-box={box} style={style}>
            <span>{words}</span>
          </div>
        </div>
      ))}
      <p>
        <ShimmerText>{words}</ShimmerText>
        <i data-after="">.</i>
      </p>
      <p>
        {words}
        <i data-after="">.</i>
      </p>
    </>
  );
}

/** Components of ours with a background of their own, inside the light. */
export function Labels() {
  return (
    <p>
      <ShimmerText>
        Press <Kbd>Esc</Kbd> to stop <Badge>Beta</Badge>
      </ShimmerText>
    </p>
  );
}

/** The two ways the docs give for an inline-block element, which WebKit leaves out of an inline root. */
export function Boxes() {
  return (
    <>
      <ShimmerText render={<p />}>
        Fast{" "}
        <span data-box="in a block" style={{ display: "inline-block" }}>
          words
        </span>
      </ShimmerText>
      <p>
        <ShimmerText>
          Fast{" "}
          <span
            data-box="with a fill"
            style={{
              display: "inline-block",
              background: "var(--muted)",
              WebkitTextFillColor: "currentColor",
            }}
          >
            words
          </span>
        </ShimmerText>
      </p>
    </>
  );
}

const lines = Array.from({ length: 20 }, (_, i) => `Line ${i + 1} of a long text`).join("\n");
const tall: CSSProperties = { margin: 20, whiteSpace: "pre", fontSize: 16, lineHeight: 1.5 };

/** Text so tall that the slant of the light reaches its first lines from the place where it waits. */
export function Tall() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        Pause motion
      </button>
      {/* On a layer of its own Chromium smooths letters in grey. Elsewhere their edges are red and blue. */}
      <div style={{ display: "flex", willChange: "transform" }}>
        <ShimmerText render={<p />} paused={paused} style={tall}>
          {lines}
        </ShimmerText>
        <ShimmerText render={<p />} duration={0} style={tall}>
          {lines}
        </ShimmerText>
      </div>
    </>
  );
}

export function Live() {
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDone(true)}>
        Go on
      </button>
      <p>
        <ShimmerText colors={done ? ["green"] : ["blue", "red"]}>
          {done ? "Nearly done with it" : "Working on it"}
        </ShimmerText>
      </p>
    </>
  );
}

export function Unlit() {
  return (
    <p>
      <ShimmerText duration={0}>Working on it</ShimmerText>
    </p>
  );
}
