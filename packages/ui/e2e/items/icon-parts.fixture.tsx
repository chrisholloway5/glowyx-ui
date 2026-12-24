// The movements of icon-parts.ts, each on a part of its own: icon-parts.spec.ts plays them.
import { createRoot } from "react-dom/client";
import { drawOn, nudge, turn } from "../../src/lib/icon-parts.js";

const parts = {
  draw: { d: "M4 12h16", motion: drawOn(300, 100) },
  nudge: { d: "M4 12h16", motion: nudge(3, 0, 400) },
  turn: { d: "M12 4v8", motion: turn(90, 400, [12, 12]) },
};

export type Moved = keyof typeof parts;

function hold(name: Moved, time: number) {
  const { motion } = parts[name];
  const part = document.getElementById(name) as unknown as SVGPathElement;
  for (const animation of part.getAnimations()) animation.cancel();
  if (motion.origin) part.style.transformOrigin = motion.origin.map((at) => `${at}px`).join(" ");
  const animation = part.animate(motion.keyframes, {
    duration: motion.duration,
    delay: motion.delay ?? 0,
    easing: motion.easing ?? "linear",
  });
  animation.pause();
  animation.currentTime = time;
}

declare global {
  interface Window {
    hold: typeof hold;
  }
}
window.hold = hold;

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <div style={{ display: "flex" }}>
      {Object.entries(parts).map(([name, { d }]) => (
        <svg key={name} viewBox="0 0 24 24" width={240} height={240} aria-hidden="true">
          <path id={name} d={d} pathLength={100} fill="none" stroke="black" strokeWidth={2} />
        </svg>
      ))}
    </div>,
  );
}
