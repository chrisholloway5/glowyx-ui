// Real scrolling: a box whose CSS makes it glide, one from right to left, and more than one leader.
import { useScrollSync } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const short = useRef<HTMLDivElement>(null);
  const long = useRef<HTMLDivElement>(null);
  const other = useRef<HTMLDivElement>(null);
  useScrollSync([short, long, other], { axis: "both" });
  const box = { width: 200, height: 200, overflow: "auto" } as const;
  return (
    <main style={{ display: "flex" }}>
      <div ref={short} data-testid="short" style={box}>
        <div style={{ width: 600, height: 700 }} />
      </div>
      <div ref={long} data-testid="long" style={{ ...box, scrollBehavior: "smooth" }}>
        <div style={{ width: 1000, height: 5321 }} />
      </div>
      <div ref={other} data-testid="rtl" dir="rtl" style={box}>
        <div style={{ width: 1000, height: 900.5 }} />
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
