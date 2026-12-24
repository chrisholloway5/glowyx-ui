import { ResizableHandle, ResizablePanel, ResizablePanels } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Panes() {
  const [width, setWidth] = useState(802);
  const [shown, setShown] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setWidth(1002)}>
        Widen
      </button>
      <button type="button" onClick={() => setWidth(400)}>
        Narrow
      </button>
      <button type="button" onClick={() => setShown(true)}>
        Show
      </button>
      <div style={{ width, height: 200 }}>
        <ResizablePanels stackBelow="sm" data-testid="panes">
          <ResizablePanel id="files" defaultSize={200} minSize={100} collapsible>
            <a href="#file">A file</a>
          </ResizablePanel>
          <ResizableHandle label="Resize the files" />
          <ResizablePanel id="code" minSize={150}>
            <p style={{ height: 300, margin: 0 }}>Code</p>
          </ResizablePanel>
          <ResizableHandle label="Resize the page" />
          <ResizablePanel id="page" minSize={150}>
            Page
          </ResizablePanel>
        </ResizablePanels>
      </div>
      <div style={{ display: shown ? "block" : "none", width: 401, height: 100 }}>
        <ResizablePanels>
          <ResizablePanel id="left" defaultSize="25%">
            Left
          </ResizablePanel>
          <ResizableHandle label="Resize the hidden one" />
          <ResizablePanel id="right">Right</ResizablePanel>
        </ResizablePanels>
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Panes />);
