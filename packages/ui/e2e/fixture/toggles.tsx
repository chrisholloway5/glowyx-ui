// Toggle, Toggle Group and Kbd in the states and places that toggles.spec.ts measures.
import { Badge, Input, Kbd, Toggle, ToggleGroup } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const icon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12h16" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const ranges = ["Daily", "Weekly", "Monthly", "Quarterly", "Yearly", "All time"];

function App() {
  return (
    <main style={{ display: "grid", gap: 16, justifyItems: "start", padding: 16 }}>
      <Toggle>Off</Toggle>
      <Toggle defaultPressed>On</Toggle>
      <Toggle disabled>Off, disabled</Toggle>
      <Toggle disabled defaultPressed>
        On, disabled
      </Toggle>
      <fieldset disabled style={{ border: 0, margin: 0, padding: 0 }}>
        <Toggle>Off, in a fieldset</Toggle>
        <Toggle defaultPressed>On, in a fieldset</Toggle>
      </fieldset>
      <Toggle variant="outline">Outline</Toggle>
      <Toggle className="active:bg-muted">Own press</Toggle>
      <Toggle
        defaultPressed
        className="data-pressed:bg-green-700 data-pressed:hover:bg-green-700 data-pressed:active:bg-green-700"
      >
        Own pressed fill
      </Toggle>
      <Toggle defaultPressed data-testid="extras">
        <span>plain</span>
        <span style={{ color: "gray", border: "1px solid gray" }}>12</span>
        <Badge>3</Badge>
        <Badge variant="outline">4</Badge>
      </Toggle>

      <Toggle size="sm">sm</Toggle>
      <Toggle size="md">md</Toggle>
      <Toggle size="lg">lg</Toggle>
      <Toggle size="icon-sm" aria-label="icon-sm">
        {icon}
      </Toggle>
      <Toggle size="icon" aria-label="icon">
        {icon}
      </Toggle>
      <Toggle size="icon-lg" aria-label="icon-lg">
        {icon}
      </Toggle>
      <Toggle aria-label="no icon size">{icon}</Toggle>

      <ToggleGroup aria-label="Align" variant="outline" defaultValue={["center"]}>
        <Toggle value="left">Left</Toggle>
        <Toggle value="center">Center</Toggle>
        <Toggle value="right">Right</Toggle>
        <Toggle value="justify" disabled>
          Justify
        </Toggle>
      </ToggleGroup>
      <div style={{ width: 288 }}>
        <ToggleGroup aria-label="Range">
          {ranges.map((range) => (
            <Toggle key={range} value={range}>
              {range}
            </Toggle>
          ))}
        </ToggleGroup>
      </div>
      <div style={{ display: "flex", gap: 8, width: 640 }}>
        <ToggleGroup aria-label="Beside an input">
          <Toggle value="day">Day</Toggle>
          <Toggle value="week">Week</Toggle>
          <Toggle value="month">Month</Toggle>
        </ToggleGroup>
        <Input aria-label="Search" />
      </div>
      <div style={{ height: 100, width: 640 }}>
        <ToggleGroup aria-label="Down" orientation="vertical" style={{ height: "100%" }}>
          <Toggle value="a">Top</Toggle>
          <Toggle value="b">Middle</Toggle>
          <Toggle value="c">Bottom</Toggle>
        </ToggleGroup>
      </div>

      <Kbd data-testid="key">K</Kbd>
      <Kbd data-testid="tall-key" className="h-8 px-3">
        K
      </Kbd>
      <Kbd data-testid="hidden-key" className="hidden">
        K
      </Kbd>
      <Kbd data-testid="flex-key" className="flex h-8" style={{ width: 48 }}>
        K
      </Kbd>
      <Kbd data-testid="symbol">⌘R</Kbd>
      <Kbd data-testid="nested-symbol">
        <span>⌘1</span>
      </Kbd>
      <Kbd data-testid="icon-key">
        {icon}
        <span>R</span>
      </Kbd>
      <p>
        <Kbd data-testid="line-text">Esc</Kbd> <Kbd data-testid="line-icon">{icon}</Kbd>
      </p>
    </main>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
