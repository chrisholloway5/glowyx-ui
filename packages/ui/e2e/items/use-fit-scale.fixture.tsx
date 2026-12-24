// A box whose height follows its width, as a frame's does, with content 1000 px wide in it.
import { useFitScale } from "glowyx-ui";
import { useRef } from "react";
import { createRoot } from "react-dom/client";

function Frame() {
  const box = useRef<HTMLDivElement>(null);
  const scale = useFitScale(box, 1000);
  return (
    <div
      ref={box}
      data-testid="box"
      style={{ boxSizing: "border-box", width: 440, padding: "0 20px", overflow: "hidden" }}
    >
      <div style={{ height: 500 * scale }}>
        <div
          data-testid="content"
          style={{ width: 1000, height: 500, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        />
      </div>
    </div>
  );
}

// biome-ignore lint/style/noNonNullAssertion: fixture() puts it in the page.
createRoot(document.getElementById("root")!).render(<Frame />);
