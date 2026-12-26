import { GradientText } from "glowyx-ui";
import { type CSSProperties, useState } from "react";
import { FittedWords } from "./fitted.js";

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

const fitted = "Build something brilliant";

export function Fitted() {
  return (
    <FittedWords
      ways={[
        <GradientText key="as it is">{fitted}</GradientText>,
        <GradientText key="without its room" className="mx-0 px-0">
          {fitted}
        </GradientText>,
      ]}
      plain={fitted}
    />
  );
}
