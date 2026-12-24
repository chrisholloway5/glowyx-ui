import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

// What a broken effect may do, for the tests of the helpers in e2e/effects/page.ts.

const Broken = ({ css = "", children }: { css?: string; children?: ReactNode }) => (
  <div data-glowyx-helpers="" className="glowyx">
    {children}
    <style>{css}</style>
  </div>
);

const paper: CSSProperties = { background: "white", color: "black", padding: 8 };

/** Texts on white, most of them harder to read than their `color` says. */
export const Texts = () => (
  <main style={paper}>
    <p data-testid="plain">Black words</p>
    <p data-testid="own" style={{ "--ink": "#888", color: "var(--ink)" } as CSSProperties}>
      Grey words
    </p>
    <p data-testid="gone" style={{ display: "none" }}>
      Not there
    </p>
    <p data-testid="faint" style={{ opacity: 0.3 }}>
      Faint words
    </p>
    <div style={{ opacity: 0.3 }}>
      <p data-testid="faint-parent">Faint with their parent</p>
    </div>
    <p data-testid="fill" style={{ WebkitTextFillColor: "rgb(240,240,240)" }}>
      Painted nearly white
    </p>
    <p data-testid="inner">
      Black words, and <span style={{ color: "rgb(240,240,240)" }}>a faint one</span>
    </p>
    <h1 data-testid="light">
      Build something{" "}
      <span
        style={{
          backgroundImage: "linear-gradient(#333,#333)",
          backgroundClip: "text",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        brilliant
      </span>
    </h1>
  </main>
);

const spin =
  "@keyframes glowyx-helpers-spin{to{rotate:9deg}}" +
  "[data-glowyx-helpers]{animation:glowyx-helpers-spin 9s linear infinite}";

/** Pauses as it should, or not at all. */
function Paused({ css }: { css: string }) {
  const [paused, setPaused] = useState(false);
  return (
    <main style={paper}>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <div data-paused={paused ? "asked" : undefined}>
        <Broken css={css} />
      </div>
      <p>Words</p>
    </main>
  );
}
export const Pauses = () => (
  <Paused css={`${spin}[data-paused] [data-glowyx-helpers]{animation-play-state:paused}`} />
);
export const NeverPauses = () => <Paused css={spin} />;

export const PrintsWords = () => <Broken>Words</Broken>;
export const PrintsHidden = () => (
  <Broken css="@media print{[data-glowyx-helpers]{visibility:hidden}}">Words</Broken>
);
export const PrintsFaint = () => (
  <Broken css="@media print{[data-glowyx-helpers]{opacity:.003}}">Words</Broken>
);
export const PrintsNothing = () => (
  <Broken css="@media print{[data-glowyx-helpers]{display:none}}">Words</Broken>
);
/** Only the copy for screen readers is left. */
export const PrintsOneCopy = () => (
  <Broken css="[data-helpers-copy]{visibility:hidden}">
    <span className="glowyx sr-only">Words</span>
    <span data-helpers-copy="" aria-hidden="true">
      Words
    </span>
  </Broken>
);
/** Two words in turn: the one that waits is hidden, as it should be. */
export const PrintsOneOfTwo = () => (
  <Broken css="[data-helpers-waits]{visibility:hidden}">
    <span className="glowyx sr-only">fast, yours</span>
    <span aria-hidden="true">
      <span>fast</span>
      <span data-helpers-waits="">yours</span>
    </span>
  </Broken>
);
/** A reveal whose rule lost its `screen`. */
export const PrintsLater = () => (
  <Broken css="@keyframes glowyx-helpers-in{from{opacity:.003}}[data-glowyx-helpers]{animation:glowyx-helpers-in 9s backwards}">
    Words
  </Broken>
);

export const Still = () => <Broken>Still</Broken>;
/** Over before anybody looks for a running animation. */
export const Short = () => (
  <Broken css="@keyframes glowyx-helpers-in{from{translate:0 80px}}[data-glowyx-helpers]{animation:glowyx-helpers-in .1s}">
    Short
  </Broken>
);
export function Script() {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const move = (now: number) => {
      frame = requestAnimationFrame(move);
      if (ref.current) ref.current.style.translate = `${(now / 10) % 100}px`;
    };
    let frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <Broken>
      <p ref={ref}>Script</p>
    </Broken>
  );
}

/** An app's reset makes this box smaller. */
export const Padded = () => (
  <Broken css="[data-glowyx-helpers]::before{content:no-open-quote;display:block;width:100px;height:20px;padding:20px}" />
);
