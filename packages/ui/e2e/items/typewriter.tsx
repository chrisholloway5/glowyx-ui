import { Typewriter } from "glowyx-ui";
import { useState } from "react";

const texts = ["teams", "side projects", "you"];

export function Headline() {
  return (
    <h1>
      <Typewriter text="Light that moves, then holds still." />
    </h1>
  );
}

/** Quick enough that a whole round takes under three seconds. */
export function Cycle() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <h1 data-line="">
        Built for <Typewriter text={texts} speed={2} interval={0.3} paused={paused} />{" "}
        <i data-beside="">today</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Ends() {
  return (
    <h1 data-line="">
      Built for <Typewriter text={texts} speed={2} interval={0.3} loop={false} />
    </h1>
  );
}

const below = { paddingTop: "150vh", paddingBottom: "100vh" };

export function Below() {
  return (
    <div style={below}>
      <Headline />
    </div>
  );
}

export function CycleBelow() {
  return (
    <div style={below}>
      <Cycle />
    </div>
  );
}

// The mark at the end goes to the wrong side when the direction is wrong.
const arabic = "وصلنا 12,480.50 طلبا اليوم!";

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40 }}>
      <p>
        <Typewriter text={arabic} />
      </p>
      <p data-plain="">{arabic}</p>
    </div>
  );
}
