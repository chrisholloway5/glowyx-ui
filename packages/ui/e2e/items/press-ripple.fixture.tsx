import { Button, PressRipple } from "glowyx-ui";
import { useState } from "react";

function Counting() {
  const [count, setCount] = useState(0);
  return (
    <Button variant="outline" style={{ width: 160 }} onClick={() => setCount(count + 1)}>
      Saved {count}
      <PressRipple duration={0.3} />
    </Button>
  );
}

export const Save = () => (
  <main style={{ padding: 60 }}>
    <input aria-label="Name" style={{ display: "block" }} />
    <Counting />
  </main>
);

/** In a box that is drawn twice as large. */
export const Scaled = () => (
  <main style={{ padding: 60 }}>
    <div style={{ transform: "scale(2)", transformOrigin: "0 0" }}>
      <Counting />
    </div>
  </main>
);

/** Rows to scroll through with a finger. */
export const Rows = () => (
  <main>
    {Array.from({ length: 30 }, (_, row) => `Row ${row + 1}`).map((name) => (
      <a key={name} href={`#${name}`} style={{ display: "block", height: 56, padding: 16 }}>
        {name}
        <PressRipple />
      </a>
    ))}
  </main>
);
