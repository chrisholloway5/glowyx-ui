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
        <button type="button" style={{ ...square, width: "100%" }}>
          Start
        </button>
      </Magnetic>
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
