import { PulseRing, type PulseRingProps } from "glowyx-ui";
import { type CSSProperties, type ReactNode, useState } from "react";

const box = (width: number, height: number, borderRadius: number | string): CSSProperties => ({
  width,
  height,
  borderRadius,
  border: "none",
  background: "gray",
});

function Page({ children, ...props }: PulseRingProps & { children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const [active, setActive] = useState(true);
  return (
    <main style={{ padding: 40 }}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <button type="button" onClick={() => setActive(!active)}>
        {active ? "Seen" : "New"}
      </button>
      <div style={{ padding: 40 }}>
        <PulseRing {...props} active={active} paused={paused}>
          {children}
        </PulseRing>
      </div>
    </main>
  );
}

export const Pill = () => (
  <Page>
    <button type="button" aria-label="Answer" style={box(200, 40, 9999)} />
  </Page>
);
export const Square = () => (
  <Page>
    <button type="button" aria-label="Answer" style={box(60, 60, 12)} />
  </Page>
);
export const Three = () => (
  <Page repeat={3}>
    <button type="button" aria-label="Answer" style={box(40, 40, "50%")} />
  </Page>
);
/** The same button on its own, to compare. */
export const Alone = () => (
  <main style={{ padding: 40 }}>
    <PulseRing>
      <button type="button">Answer the call</button>
    </PulseRing>
    <button type="button">Answer the call</button>
  </main>
);
