import { Button, IconSwap } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

const box = (size: number, name: string) => (
  <svg width={size} height={size} viewBox="0 0 10 10" aria-hidden data-testid={name}>
    <path d="M0 0h10v10H0z" />
  </svg>
);

export function Switched() {
  const [value, setValue] = useState("small");
  const icons = { small: box(10, "small"), middle: box(20, "middle"), large: box(30, "large") };
  return (
    <div>
      {[...Object.keys(icons), "nothing"].map((name) => (
        <button key={name} type="button" onClick={() => setValue(name)}>
          {name}
        </button>
      ))}
      <div style={{ padding: 40 }}>
        <IconSwap icons={icons} value={value as "small"} data-testid="swap" />
      </div>
    </div>
  );
}

export function Sizes() {
  return (
    <div>
      <Button size="icon" aria-label="Its own size">
        <IconSwap icons={{ a: box(24, "free") }} value="a" />
      </Button>
      <Button size="icon" aria-label="A size">
        <IconSwap icons={{ a: box(24, "sized") }} value="a" size="lg" data-testid="box" />
      </Button>
    </div>
  );
}

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div>
      <Switched />
      <Sizes />
    </div>,
  );
}
