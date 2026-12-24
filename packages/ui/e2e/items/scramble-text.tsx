import { ScrambleText } from "glowyx-ui";
import { useState } from "react";

export function Headline() {
  return (
    <>
      <h1 style={{ margin: 16, fontSize: 40 }}>
        <ScrambleText>Clear signal, out of the static</ScrambleText> <i data-beside="">now</i>
      </h1>
      <p data-beside="">The next line</p>
    </>
  );
}

export function Status() {
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDone(true)}>
        Deploy
      </button>
      <p role="status">
        <ScrambleText>{done ? "Deployed" : "Building"}</ScrambleText>
      </p>
    </>
  );
}

export function Below() {
  return (
    <div style={{ paddingTop: "150vh", paddingBottom: "150vh" }}>
      <Headline />
    </div>
  );
}

// The mark at the end goes to the wrong side when the direction is wrong.
const arabic = "وصلنا 12,480.50 طلبا اليوم!";

export function Arabic() {
  return (
    <div dir="rtl" lang="ar" style={{ fontSize: 40 }}>
      <p>
        <ScrambleText>{arabic}</ScrambleText>
      </p>
      <p data-plain="">{arabic}</p>
    </div>
  );
}

/** Large type that ends at the margin of a phone. */
export function Edge() {
  return (
    <p style={{ width: "max-content", margin: "16px 16px 16px auto", fontSize: 64 }}>
      <ScrambleText>static</ScrambleText>
    </p>
  );
}
