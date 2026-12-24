import { RotatingText } from "glowyx-ui";
import { useState } from "react";

const words = ["brilliant", "fast", "people remember", "yours"];

export function Headline() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1 data-line="">
        Build something <RotatingText words={words} interval={0.4} paused={paused} />{" "}
        <i data-beside="">today</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Ends() {
  return (
    <h1 data-line="">
      Build something <RotatingText words={["fast", "yours"]} interval={0.3} loop={false} />
    </h1>
  );
}

export function NoRest() {
  return (
    <h1>
      <RotatingText words={["fast", "brilliant"]} interval={0} />
    </h1>
  );
}

/** A short word in the room of a long one, in a centred and indented text, beside the same words as plain text. */
export function Centred() {
  return (
    <div style={{ textAlign: "center", textIndent: 40, fontSize: 32 }}>
      <p>
        Build something <RotatingText words={["fast", "people remember"]} interval={60} />
      </p>
      <p data-plain="">
        Build something <span>fast</span>
      </p>
    </div>
  );
}

const sizes = Array.from({ length: 50 }, (_, i) => 11 + i);

/** Phrases that are the widest in their list, in many sizes, on lines with room for them. */
export function Phrases() {
  return ["people remember", "in ten minutes", "ready to ship"].flatMap((phrase) =>
    ["Georgia, serif", "system-ui"].flatMap((fontFamily) =>
      sizes.map((fontSize) => (
        <p
          key={`${phrase} ${fontFamily} ${fontSize}`}
          style={{ fontFamily, fontSize, fontWeight: 700, margin: 0 }}
        >
          Built <RotatingText words={[phrase, "fast"]} interval={60} />
        </p>
      )),
    ),
  );
}

/** One slide over another, which is hidden. */
export function Slides() {
  return (
    <div style={{ position: "relative", height: 60 }}>
      <h2 style={{ position: "absolute", margin: 0 }}>Ship today</h2>
      <h2 style={{ position: "absolute", margin: 0, visibility: "hidden" }}>
        Grow <RotatingText words={["slowly", "steadily"]} interval={0.3} />
      </h2>
    </div>
  );
}
