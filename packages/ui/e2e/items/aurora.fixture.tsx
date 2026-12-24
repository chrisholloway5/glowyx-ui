import { Aurora } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

/** The parent as Aurora's page shows it, without Tailwind. */
const section: CSSProperties = {
  position: "relative",
  isolation: "isolate",
  overflow: "hidden",
};

export function Hero() {
  const [paused, setPaused] = useState(false);
  return (
    <main style={{ paddingTop: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <section data-testid="hero" style={section}>
        <Aurora data-testid="aurora" paused={paused} />
        <h1>Build something brilliant</h1>
      </section>
    </main>
  );
}

/** A light at speed 0, and one beside it that says when lights begin to move. */
export function Still() {
  return (
    <>
      <section style={section}>
        <Aurora data-testid="still" speed={0} />
        <p>Still light</p>
      </section>
      <section style={section}>
        <Aurora data-testid="moving" />
        <p>Moving light</p>
      </section>
    </>
  );
}

/** A light whose speed changes while it runs. */
export function Paced() {
  const [speed, setSpeed] = useState(2);
  return (
    <section style={section}>
      <Aurora data-testid="paced" speed={speed} />
      <button type="button" onClick={() => setSpeed(speed ? 0 : 2)}>
        Calm
      </button>
    </section>
  );
}

export function Rounded() {
  return (
    <div data-testid="rounded" style={{ ...section, height: 288, margin: 24, borderRadius: 16 }}>
      <Aurora paused />
    </div>
  );
}
