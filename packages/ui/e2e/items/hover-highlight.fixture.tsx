import { HoverHighlight, HoverHighlightItem } from "glowyx-ui";
import { useState } from "react";

const names = ["Overview", "Projects", "Team", "Billing"];

function Items({ onChoose }: { onChoose?: (name: string) => void }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
      {names.map((name, i) => (
        <HoverHighlightItem
          key={name}
          value={name}
          render={
            <button
              type="button"
              onClick={() => onChoose?.(name)}
              style={{
                background: "none",
                border: 0,
                width: 110,
                height: 40 + 4 * i,
                borderRadius: 6 + 2 * i,
              }}
            >
              {name}
            </button>
          }
        />
      ))}
    </div>
  );
}

export function Current() {
  const [value, setValue] = useState("Projects");
  return (
    <main style={{ padding: 40 }}>
      <HoverHighlight value={value} duration={0.5} style={{ border: "3px solid", padding: 20 }}>
        <Items onChoose={setValue} />
      </HoverHighlight>
    </main>
  );
}

export function Free() {
  return (
    <main style={{ padding: 40 }}>
      <HoverHighlight duration={0.5}>
        <div
          data-testid="scroller"
          style={{ height: 120, overflow: "auto", position: "relative", border: "2px solid" }}
        >
          <Items />
          <div style={{ height: 400 }} />
        </div>
      </HoverHighlight>
    </main>
  );
}
