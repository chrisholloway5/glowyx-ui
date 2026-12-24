import { Beams } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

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
      <Beams paused={paused} />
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

function Alone({ style }: { style?: CSSProperties }) {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <Beams style={style} />
    </section>
  );
}

/** The light alone, as large as the window. */
export function Bare() {
  return <Alone />;
}

export function FromTheRight() {
  return <Alone style={{ scale: "-1 1" }} />;
}

/** A section so tall that the light has a height of its own, with a link in its light. */
export function Tall() {
  return (
    <section style={{ ...parent, height: 2000 }}>
      <Beams style={{ bottom: "auto", height: 900 }} />
      <a href="#there">Read on</a>
    </section>
  );
}
