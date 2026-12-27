// The marks and what people do with them. sample-logo.spec.ts measures the last ones.

import { createRoot } from "react-dom/client";
import { SampleLogo, SampleMark, sampleLogos } from "../../src/components/ui/sample-logo.js";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 32 } as const;

export function Marks() {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(7rem, 1fr))",
        gap: 32,
        width: "100%",
      }}
    >
      {sampleLogos.map(({ mark, name, typeface }) => (
        <SampleLogo key={name} {...{ mark, name, typeface }} layout="stacked" size="lg" />
      ))}
    </div>
  );
}

export function Row() {
  return (
    <div style={row} data-testid="row">
      {sampleLogos.slice(0, 6).map(({ mark, name, typeface }) => (
        <SampleLogo key={name} {...{ mark, name, typeface }} tone="muted" />
      ))}
    </div>
  );
}

export function InACard() {
  return (
    <figure
      className="glowyx rounded-xl border border-border bg-card"
      style={{ maxWidth: 420, padding: 24, margin: 0 }}
    >
      <SampleLogo mark={7} name="Ardenquay" typeface="wide" tone="color" />
      <blockquote style={{ margin: "16px 0" }}>
        We moved three depots over in a week, and nobody had to stay late for it.
      </blockquote>
      <figcaption className="glowyx text-muted-foreground text-sm">
        Head of transport, Ardenquay
      </figcaption>
    </figure>
  );
}

export function Sizes() {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      {(["sm", "md", "lg"] as const).map((size) => (
        <div key={size} style={row}>
          <SampleLogo name="Osterfen" mark={1} size={size} />
          <SampleLogo name="Pellingrove" mark={2} size={size} typeface="serif" tone="color" />
          <SampleLogo name="Rowlantern" mark={4} size={size} typeface="mono" layout="word" />
          <SampleLogo name="Holmquay" mark={16} size={size} typeface="wide" layout="stacked" />
        </div>
      ))}
    </div>
  );
}

export function Colored() {
  return (
    <div style={row}>
      {sampleLogos.map(({ mark, name }) => (
        <SampleMark key={name} mark={mark} tone="color" size="lg" label={name} />
      ))}
    </div>
  );
}

export function Narrow() {
  return (
    <div style={{ width: 120 }} data-testid="narrow">
      <SampleLogo name="Hobbincroft and Daughters" mark={15} />
      <SampleLogo name="Hobbincroft and Daughters" mark={15} layout="stacked" />
      <SampleLogo name="Hobbincroft and Daughters" layout="word" typeface="wide" />
    </div>
  );
}

const root = globalThis.document?.getElementById("root");
if (root) {
  createRoot(root).render(
    <main>
      <Marks />
      <Row />
      <Narrow />
    </main>,
  );
}
