import { WeightText, type WeightTextProps } from "glowyx-ui";
import { type CSSProperties, useState } from "react";

const type: CSSProperties = { font: "400 32px/1.5 Weighted", margin: 20 };

function Pausable({ children, ...props }: WeightTextProps) {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setPaused(!paused)}>
        {paused ? "Resume motion" : "Pause motion"}
      </button>
      <p style={type}>
        <WeightText paused={paused} {...props}>
          {children}
        </WeightText>
      </p>
    </>
  );
}

export const Wave = () => <Pausable motion="wave">Slow and heavy</Pausable>;

/** So narrow that the line breaks, and words follow it. */
export function Paragraph() {
  return (
    <p style={{ ...type, width: 300 }}>
      <WeightText motion="breathe">Slow boats carry bright lanterns</WeightText>{" "}
      <span id="after">over quiet water</span>
    </p>
  );
}

export function Menu() {
  return (
    <nav style={{ ...type, display: "flex", gap: 24 }}>
      {["Boats", "Harbours", "Tides"].map((name) => (
        <a key={name} href={`#${name}`}>
          <WeightText>{name}</WeightText>
        </a>
      ))}
    </nav>
  );
}

export function Scroll() {
  return (
    <div style={{ ...type, paddingTop: 1500, paddingBottom: 1500 }}>
      <WeightText motion="scroll">Gaining weight</WeightText>
    </div>
  );
}

export function Scripts() {
  return (
    <div style={{ ...type, width: 220 }}>
      <p id="arabic">
        <WeightText>مرحبا بكم في الميناء</WeightText>
      </p>
      <p id="mixed">
        <WeightText>Glowyx مرحبا 12</WeightText>
      </p>
      <p id="long">
        <WeightText>{"W".repeat(40)}</WeightText>
      </p>
    </div>
  );
}
