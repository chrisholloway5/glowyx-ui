import { Waves, type WavesOwnProps } from "glowyx-ui";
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
        justifyContent: "flex-start",
        paddingTop: 40,
        boxSizing: "border-box",
        gap: 16,
        textAlign: "center",
      }}
    >
      <Waves paused={paused} />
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

function Alone(props: WavesOwnProps & { style?: CSSProperties }) {
  return (
    <section style={{ ...parent, height: "100vh" }}>
      <Waves {...props} />
    </section>
  );
}

/** The light alone, as large as the window. */
export function Bare() {
  return <Alone />;
}

export function Sunk() {
  return <Alone style={{ bottom: -64 }} />;
}

export function FromTheTop() {
  return <Alone style={{ rotate: "180deg" }} />;
}

export function Coloured() {
  return <Alone colors={["red", "blue", "lime"]} />;
}

export function Quick() {
  return <Alone speed={2} />;
}
