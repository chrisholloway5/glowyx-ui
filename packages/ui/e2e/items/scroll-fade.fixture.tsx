// Lists that scroll: masked at both ends, with a shade, sideways, and with rows that take the focus.
import { ScrollFade } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const rows = Array.from({ length: 30 }, (_, index) => `Row ${index + 1}`);

const box = { width: 240, height: 200 };

createRoot(document.getElementById("root") as HTMLElement).render(
  <div style={{ display: "grid", gap: 24, justifyItems: "start" }}>
    {(["mask", "shadow", "line"] as const).map((variant) => (
      <ScrollFade key={variant} variant={variant} data-testid={variant} style={box}>
        {rows.map((row) => (
          <div key={row} style={{ height: 32 }}>
            {row}
          </div>
        ))}
      </ScrollFade>
    ))}
    <ScrollFade axis="x" data-testid="sideways" style={{ width: 240 }}>
      <div style={{ display: "flex", width: "max-content" }}>
        {rows.map((row) => (
          <span key={row} style={{ width: 80 }}>
            {row}
          </span>
        ))}
      </div>
    </ScrollFade>
    <ScrollFade data-testid="buttons" style={box}>
      {rows.map((row) => (
        <button key={row} type="button" style={{ display: "block", height: 32 }}>
          {row}
        </button>
      ))}
    </ScrollFade>
    <ScrollFade data-testid="short" style={box}>
      Nothing to scroll
    </ScrollFade>
  </div>,
);
