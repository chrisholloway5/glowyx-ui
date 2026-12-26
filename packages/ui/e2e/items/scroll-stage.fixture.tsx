import { ScrollStage, type ScrollStageProps } from "glowyx-ui";
import { useState } from "react";

function Page({ before = 900, after = 900, ...props }: ScrollStageProps & Room) {
  const [pressed, setPressed] = useState(0);
  return (
    <main style={{ width: "50%", marginInlineStart: "10%" }}>
      <div style={{ height: before }} />
      <ScrollStage {...props} data-testid="stage">
        <div data-testid="thing" style={{ height: 300, position: "relative" }}>
          <button
            type="button"
            onClick={() => setPressed((times) => times + 1)}
            // Safari's own colour for a button is see-through, which the check of the printed page refuses.
            style={{ position: "absolute", left: 0, top: 0, width: 80, height: 40, color: "black" }}
          >
            Play
          </button>
          <output>{pressed}</output>
        </div>
      </ScrollStage>
      <div style={{ height: after }} />
    </main>
  );
}
interface Room {
  before?: number;
  after?: number;
}

export const Tilted = () => <Page amount={1} />;
export const Low = () => <Page from="low" amount={1} after={0} />;
export const Bleed = () => <Page from="small" amount={1} bleed />;
/** It can be seen when the page opens. */
export const Seen = () => <Page before={300} amount={1} />;
export const Hero = () => <Page before={300} amount={1} start="load" />;
