import { WaveText, type WaveTextProps } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const type: CSSProperties = { font: "32px/1.5 Georgia, serif", margin: 20 };

function Pausable({ children, ...props }: WaveTextProps) {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <p style={type}>
        <WaveText paused={paused} {...props}>
          {children}
        </WaveText>
      </p>
    </>
  );
}

export const Status = () => <Pausable>Working on it</Pausable>;
export const High = () => <Pausable height="high">Working on it</Pausable>;
export const Light = () => <Pausable motion="light">AVA Wave To</Pausable>;
export const Once = () => (
  <Pausable repeat={1} duration={0.6}>
    Working on it
  </Pausable>
);

/** The same words in the wave and plain, in a column whose width the spec changes. */
export function Column() {
  const text = "Slow boats carry bright lanterns over quiet water";
  return (
    <div id="column" style={{ ...type, margin: 0, width: 300 }}>
      <p id="wave" style={{ margin: 0 }}>
        <WaveText height="high">{text}</WaveText>
      </p>
      <p id="plain" style={{ margin: 0 }}>
        {text}
      </p>
    </div>
  );
}

export const Long = () => (
  <p style={type}>
    <WaveText>
      {
        "Slow boats carry bright lanterns over quiet water while the town goes to sleep behind them tonight"
      }
    </WaveText>
  </p>
);

/** A word that is wider than its column. */
export const Wide = () => (
  <p style={{ ...type, width: 220, margin: 0 }}>
    <WaveText>{"W".repeat(40)}</WaveText>
  </p>
);

const arabic = "أهلا بكم في الميناء";
/** Arabic on this page and, in the last line, a line of English. */
export const Directions = () => (
  <>
    <p style={type} data-line="wave">
      <WaveText>{arabic}</WaveText>
    </p>
    <p style={type} data-line="plain" dir="rtl">
      {arabic.split(" ").map((word, i) => (
        <span key={word} data-word="">
          {i > 0 ? " " : ""}
          {word}
        </span>
      ))}
    </p>
    <p style={type} data-line="english">
      <WaveText>Working on it</WaveText>
    </p>
  </>
);

export function Changing() {
  const [done, setDone] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setDone(true)}>
        Go on
      </button>
      <p style={type}>
        <WaveText height="high">{done ? "Nearly there" : "Working on it"}</WaveText>
      </p>
    </>
  );
}
