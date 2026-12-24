import { GridPattern } from "glowyx-ui";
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
      <GridPattern paused={paused} />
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

/** The sheet alone, as large as the window. */
export function Bare() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <GridPattern quiet={false} />
    </section>
  );
}

export function Lines() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <GridPattern variant="lines" quiet={false} />
    </section>
  );
}

/** As the page advises for text that isn't in the middle. */
export function Faint() {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <GridPattern style={{ opacity: 0.3 }} />
    </section>
  );
}

export function Changing() {
  const [lines, setLines] = useState(false);
  return (
    <section style={parent}>
      <GridPattern {...(lines ? { variant: "lines", gap: 60 } : {})} />
      <button type="button" onClick={() => setLines(!lines)}>
        Change
      </button>
    </section>
  );
}
