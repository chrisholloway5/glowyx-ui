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

/** The marks of the outer level are far wider than those of the inner one, in any font. */
export function Quotes() {
  return (
    <div style={{ quotes: '"((((((" "))))))" "!" "!"' }}>
      <q>same</q>
      <h1>
        <Typewriter text="Light that moves." />
      </h1>
      <q>same</q>
    </div>
  );
}

const unspaced = [
  "光は動き、そして静かに止まります。「読む人」のための文字です。",
  "빛은움직이고조용히멈춥니다. 읽는사람을위한글자입니다.",
  "State-of-the-art light, open-source/self-hosted, for everybody.",
  "مرحبا open-source/self-hosted state-of-the-art بالعالم",
];

/** Each text, and the same one plain. Without kerning, a text in pieces is as wide as a whole one. */
export function Lines() {
  return (
    <div style={{ padding: 16, fontSize: 32, fontKerning: "none", fontVariantLigatures: "none" }}>
      {unspaced.map((text) => (
        <div key={text}>
          <p>
            <Typewriter text={text} />
          </p>
          <p data-plain="">{text}</p>
        </div>
      ))}
      <Typewriter text={[unspaced[0] ?? "", "文字"]} />
      <p data-one-line="" style={{ fontSize: 16 }}>
        <Typewriter text={["「光」、「影」。（あ）、い", "文字"]} paused />
      </p>
    </div>
  );
}

export function Centred() {
  return (
    <h1 style={{ textAlign: "center", textIndent: 40 }}>
      Built for <Typewriter text={["you", "landing pages"]} paused />
    </h1>
  );
}
