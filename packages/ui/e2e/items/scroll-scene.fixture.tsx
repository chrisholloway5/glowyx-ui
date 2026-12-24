import { useState } from "react";
import { createRoot } from "react-dom/client";
import { ScrollScene, ScrollSceneStage } from "../../src/components/effects/scroll-scene.js";

function Page() {
  const [lines, setLines] = useState(1);
  const [progress, setProgress] = useState(-1);
  return (
    <>
      <button type="button" style={{ position: "fixed", right: 0 }} onClick={() => setLines(60)}>
        {`Say more ${progress}`}
      </button>
      <div style={{ height: 300 }} />
      <ScrollScene data-testid="scene" top={50} phases={3} onProgress={setProgress}>
        <ScrollSceneStage data-testid="stage">
          {Array.from({ length: lines }, (_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: they are only added at the end
            <p key={i}>A line on the stage</p>
          ))}
          <button type="button">First</button>
          <button type="button" data-phase-at={2 / 3}>
            Third
          </button>
        </ScrollSceneStage>
      </ScrollScene>
      <ScrollScene data-testid="next" length={1}>
        <ScrollSceneStage>
          <button type="button">Next</button>
        </ScrollSceneStage>
      </ScrollScene>
      <div
        data-testid="panel"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a box that scrolls
        tabIndex={0}
        style={{ height: 200, overflow: "auto" }}
      >
        <ScrollScene data-testid="inner" length={1}>
          <ScrollSceneStage data-testid="inner-stage">In a panel</ScrollSceneStage>
        </ScrollScene>
      </div>
      <div style={{ height: 1000 }} />
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Page />);
