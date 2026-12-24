import { Button, Magnetic } from "glowyx-ui";
import { useState } from "react";

// Square corners: a pointer there is the first to lose a button that moves.
const square = { width: 140, height: 44, padding: 0, border: 0 } as const;

export function Hero() {
  return (
    <main style={{ padding: 24 }}>
      <Magnetic>
        <Button>Start free</Button>
      </Magnetic>
    </main>
  );
}

/** Two buttons 16 px apart, on a page that scrolls. */
export function Pair() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ height: 3000, padding: 80 }}>
      <Magnetic>
        <button type="button" style={square} onClick={() => setPressed(pressed + 1)}>
          Start
        </button>
      </Magnetic>
      <Magnetic style={{ marginLeft: 16 }}>
        <button type="button" style={square}>
          Docs
        </button>
      </Magnetic>
      <output>{pressed}</output>
    </main>
  );
}

export function Disabled() {
  return (
    <main style={{ padding: 80 }}>
      <Magnetic>
        <Button disabled>Sold out</Button>
      </Magnetic>
    </main>
  );
}

export function Wide() {
  return (
    <main style={{ width: 300, padding: 24 }}>
      <Magnetic style={{ width: "100%" }}>
        <Button>Start</Button>
      </Magnetic>
    </main>
  );
}

/** A flex column, a grid, and a row with something taller in it: each beside a Button without Magnetic. */
export function Stretched() {
  const pair = (
    <>
      <Button>Start</Button>
      <Magnetic>
        <Button>Start</Button>
      </Magnetic>
    </>
  );
  return (
    <main style={{ width: 300, padding: 80 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>{pair}</div>
      <div style={{ display: "grid", gap: 40, marginTop: 40 }}>{pair}</div>
      <div style={{ display: "flex", gap: 40, height: 120, marginTop: 40 }}>{pair}</div>
    </main>
  );
}

/** Things without a background of their own, so that what lies behind their words shows. */
export function Bare() {
  return (
    <main style={{ display: "flex", gap: 80, padding: 80 }}>
      <Magnetic>
        <Button variant="link">Talk to us</Button>
      </Magnetic>
      <Magnetic>
        <Button variant="ghost">Talk to us</Button>
      </Magnetic>
    </main>
  );
}

/** Small print as close below as the docs allow. */
export function Caption() {
  return (
    <main style={{ width: 160, padding: 80, textAlign: "center" }}>
      <Magnetic>
        <Button size="lg">Start free</Button>
      </Magnetic>
      <p style={{ height: 20, margin: "16px 0 0", fontSize: 14 }}>No card required</p>
    </main>
  );
}

/** As far as it can go, and further than the button is high. */
export function Far() {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ padding: 120 }}>
      <Magnetic distance={64} reach={0}>
        <button type="button" style={square} onClick={() => setPressed(pressed + 1)}>
          Start
        </button>
      </Magnetic>
      <output>{pressed}</output>
    </main>
  );
}

/** A press starts work, as in a form: the button loads under a pointer that hasn't moved. */
export function Busy() {
  const [loading, setLoading] = useState(false);
  return (
    <main style={{ padding: 80 }}>
      <Magnetic>
        <Button loading={loading} onClick={() => setLoading(true)}>
          Send
        </Button>
      </Magnetic>
    </main>
  );
}
