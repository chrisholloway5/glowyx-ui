// Real scrolling with stops, some that nothing is to pass, a scrollbar that takes up room, and links that the browser would drag away.
import { useDragScroll } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

function Page() {
  const row = useRef<HTMLDivElement>(null);
  const dragging = useDragScroll(row);
  const free = useRef<HTMLDivElement>(null);
  useDragScroll(free, { wheel: true });
  const stops = useRef<HTMLDivElement>(null);
  useDragScroll(stops, { wheel: true });
  return (
    <main style={{ height: 3000 }}>
      <output>{dragging ? "dragging" : "still"}</output>
      <div
        ref={row}
        data-testid="row"
        style={{
          display: "flex",
          width: 400,
          overflowX: "scroll",
          scrollSnapType: "x mandatory",
          scrollBehavior: "smooth",
        }}
      >
        {Array.from({ length: 12 }, (_, i) => (
          <a
            // biome-ignore lint/suspicious/noArrayIndexKey: they never change
            key={i}
            href={`#card-${i}`}
            style={{ flex: "0 0 150px", height: 100, scrollSnapAlign: "start" }}
          >
            Card {i}
          </a>
        ))}
      </div>
      <div
        ref={stops}
        data-testid="stops"
        style={{ display: "flex", width: 400, overflowX: "auto", scrollSnapType: "x mandatory" }}
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <div
            key={i}
            style={{
              flex: "0 0 240px",
              height: 100,
              scrollSnapAlign: "start",
              scrollSnapStop: "always",
            }}
          >
            Stop {i}
          </div>
        ))}
      </div>
      <div ref={free} data-testid="free" style={{ width: 400, overflowX: "auto" }}>
        <div style={{ width: 1000, height: 100 }}>Free</div>
      </div>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
