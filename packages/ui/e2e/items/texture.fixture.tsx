import { Texture } from "glowyx-ui";
import type { CSSProperties } from "react";

const materials = ["grain", "paper", "linen", "brushed", "speckle", "scanlines"] as const;
const box: CSSProperties = {
  position: "relative",
  isolation: "isolate",
  width: 240,
  height: 128,
};

/** Every material at its strongest on one surface, and beside them muted text's colour. */
function Sheet({ background }: { background: string }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", width: 960 }}>
      {materials.map((variant) => (
        <div key={variant} data-testid={variant} style={{ ...box, background }}>
          <Texture variant={variant} strength="strong" />
        </div>
      ))}
      <div data-testid="muted" style={{ ...box, background: "var(--muted-foreground)" }} />
    </div>
  );
}

export const OnThePage = () => <Sheet background="var(--background)" />;
export const OnWhite = () => <Sheet background="rgb(255, 255, 255)" />;
export const OnGrey = () => <Sheet background="rgb(128, 128, 128)" />;

export function AtFullStrength() {
  return (
    <div data-testid="box" style={{ ...box, background: "rgb(128, 128, 128)" }}>
      <Texture style={{ opacity: 1 }} />
    </div>
  );
}

const cover: CSSProperties = { display: "block", width: "100%", height: "100%" };

export function Over() {
  return (
    <>
      {[false, true].map((over) => (
        <div key={String(over)} data-testid={over ? "over" : "behind"} style={box}>
          <Texture over={over} style={{ opacity: 1 }} />
          <a href="#there" style={{ ...cover, background: "rgb(128, 128, 128)" }}>
            {over ? "Over" : "Behind"}
          </a>
        </div>
      ))}
    </>
  );
}

export function Rounded() {
  return (
    <div data-testid="box" style={{ ...box, borderRadius: 64, background: "rgb(128, 128, 128)" }}>
      <Texture style={{ opacity: 1 }} />
    </div>
  );
}
