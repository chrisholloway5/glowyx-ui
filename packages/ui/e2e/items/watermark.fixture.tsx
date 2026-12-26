import { Watermark } from "glowyx-ui";

const lines = Array.from({ length: 20 }, (_, i) => `Line ${i + 1}`);

/** Longer than its box, which scrolls. */
export const Scrolling = () => (
  <div style={{ height: 200, overflowY: "auto", font: "16px/2 sans-serif" }}>
    <Watermark text="Draft">
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      <button type="button">Accept</button>
    </Watermark>
  </div>
);

export const Paper = () => (
  <Watermark text="Copy" print="only">
    <p>Receipt 2041</p>
  </Watermark>
);

/** In a font that is wider than most. */
export const Wide = () => (
  <Watermark text={["mira.holt@northpier.example", "MMMMMMMMMM"]} gap="sm" size="sm">
    <p style={{ height: 200 }}>Figures</p>
  </Watermark>
);
