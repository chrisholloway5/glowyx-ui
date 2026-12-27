// The browser's own animations, which jsdom has none of.
import { type UseKeyframesReturn, useKeyframes } from "glowyx-ui";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

declare global {
  interface Window {
    hook: UseKeyframesReturn;
  }
}

function Page() {
  const box = useRef<HTMLDivElement>(null);
  const hook = useKeyframes(box, { duration: 80 });
  useEffect(() => {
    window.hook = hook;
  });
  return (
    <div ref={box} data-testid="box" data-playing={hook.playing} style={{ width: 80, opacity: 1 }}>
      Box
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
