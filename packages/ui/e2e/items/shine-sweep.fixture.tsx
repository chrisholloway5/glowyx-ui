import { ShineSweep } from "glowyx-ui";
import type { CSSProperties } from "react";

const box: CSSProperties = {
  position: "relative",
  display: "block",
  width: 240,
  height: 60,
  margin: 40,
  borderRadius: 16,
  border: 0,
  background: "rgb(20, 40, 120)",
  color: "white",
};

export function Pressed() {
  return (
    <button type="button" style={box} onClick={({ currentTarget }) => currentTarget.append("!")}>
      Book
      <ShineSweep duration={0.6} />
    </button>
  );
}

/** Slow enough to stop on the way, and wide enough to see where the band is. */
export function Slow() {
  return (
    <>
      <button type="button" style={box}>
        Before
      </button>
      <button type="button" data-testid="host" style={{ ...box, width: 250, height: 200 }}>
        Slow
        <ShineSweep duration={20} angle={45} width={0.2} color="rgb(255, 0, 0)" intensity={0.6} />
      </button>
    </>
  );
}

export function Again() {
  return (
    <>
      <div style={box}>
        New
        <ShineSweep playOn="interval" interval={1} duration={0.9} />
      </div>
      <div style={{ height: 3000 }} />
    </>
  );
}

export function Below() {
  return (
    <>
      <div style={{ height: 1500 }} />
      <div style={box}>
        New
        <ShineSweep playOn="view" duration={20} />
      </div>
    </>
  );
}
