import { Particles } from "glowyx-ui";
import { useState } from "react";

/** The parent, with the three declarations the docs name. */
const parent = {
  position: "relative",
  isolation: "isolate",
  overflow: "hidden",
  height: 480,
} as const;

export function Hero() {
  const [paused, setPaused] = useState(false);
  return (
    <section
      style={{
        ...parent,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        textAlign: "center",
      }}
    >
      <Particles paused={paused} />
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1 style={{ margin: 0, fontSize: 36 }}>Build something brilliant</h1>
      <p style={{ margin: 0, maxWidth: 288, color: "var(--muted-foreground)" }}>
        Light that moves only while you can see it, behind words that stay readable.
      </p>
    </section>
  );
}

/** The light and the dust alone, as large as the window. */
export function Bare() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <Particles quiet={false} />
    </section>
  );
}

/** As the page advises for text that isn't in the middle. */
export function Faint() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <Particles style={{ opacity: 0.3 }} />
    </section>
  );
}

/** A section further down a page that scrolls, with a button far from where the light starts. */
export function Follow() {
  return (
    <div style={{ padding: "400px 0 1200px" }}>
      <section style={parent}>
        <Particles interactive />
        <button type="button" style={{ position: "absolute", left: 160, bottom: 40 }}>
          Start
        </button>
      </section>
    </div>
  );
}
