import { GradientText } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

export function Headline() {
  const [paused, setPaused] = useState(false);
  return (
    <main>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1>
        Build something{" "}
        <GradientText data-testid="gradient" duration={8} paused={paused}>
          brilliant
        </GradientText>
      </h1>
    </main>
  );
}

/** Words in boxes that are as wide as they are: a float, a block in a line, a fitted block and a flex item. */
export function Fitted() {
  const boxes: CSSProperties[] = [
    { float: "left" },
    { display: "inline-block" },
    { width: "fit-content" },
    {},
  ];
  return boxes.map((style, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: the boxes stay as they are.
    <div key={i} style={{ display: i === 3 ? "flex" : "flow-root" }}>
      <div style={style}>
        <GradientText>Ship it by Friday</GradientText>
      </div>
    </div>
  ));
}

// The same slanted word twice, in black: its last letter leans out of its box.
const slanted: CSSProperties = { font: "italic 60px/1.5 Georgia, serif", margin: "0 40px" };

export function Slanted() {
  return (
    <p style={slanted} data-testid="slanted">
      <GradientText colors={["black"]}>jeff</GradientText>
      <i />
    </p>
  );
}

export function Solid() {
  return (
    <p style={slanted} data-testid="solid">
      <span style={{ color: "black" }}>jeff</span>
      <i />
    </p>
  );
}
