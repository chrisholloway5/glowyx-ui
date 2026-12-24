import { useResizeHandle } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Split() {
  const [width, setWidth] = useState(200);
  const { handleProps, dragging } = useResizeHandle({
    size: width,
    min: 100,
    max: 400,
    controls: "pane",
    onResizeEnd: setWidth,
  });
  return (
    <>
      <div style={{ display: "flex", width: 600, height: 200 }}>
        <div id="pane" style={{ width, flexShrink: 0, overflow: "hidden" }}>
          Some words beside the line
        </div>
        <hr
          {...handleProps}
          aria-label="Width"
          style={{ ...handleProps.style, width: 8, height: "auto", margin: 0, border: 0 }}
        />
        {/* A frame swallows the pointer from whoever listens on the document. */}
        <iframe title="Page" srcDoc="<p>Some words in a frame</p>" style={{ flex: 1, border: 0 }} />
      </div>
      <output>{dragging ? "dragging" : "still"}</output>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Split />);
