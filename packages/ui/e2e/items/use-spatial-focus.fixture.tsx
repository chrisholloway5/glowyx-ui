// Tiles with real places, boxes that scroll and the library's own menu, of which jsdom has none.
import { Menu, MenuContent, MenuItem, MenuTrigger } from "glowyx-ui";
import { StrictMode, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { useSpatialFocus } from "../../src/hooks/use-spatial-focus.js";

const tile = { height: 60 };

function Page() {
  const area = useRef<HTMLElement>(null);
  useSpatialFocus(area);
  // The hook listens from here on, which may be a little after the page is drawn.
  useEffect(() => area.current?.setAttribute("data-ready", ""), []);
  return (
    <main
      ref={area}
      data-testid="area"
      style={{ width: 400, height: 260, overflow: "auto", padding: 10 }}
    >
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        <button type="button" style={{ ...tile, gridColumn: "span 2" }}>
          Wide
        </button>
        <button type="button" style={tile}>
          Corner
        </button>
        <button type="button" style={tile}>
          One
        </button>
        <button type="button" style={tile}>
          Two
        </button>
        <button type="button" style={tile}>
          Three
        </button>
        <input aria-label="Search" defaultValue="tea" style={{ ...tile, gridColumn: "span 2" }} />
        <button type="button" hidden>
          Hidden
        </button>
        <Menu>
          <MenuTrigger>Options</MenuTrigger>
          <MenuContent>
            <MenuItem>Rename</MenuItem>
            <MenuItem>Delete</MenuItem>
          </MenuContent>
        </Menu>
        <button type="button" style={{ ...tile, marginTop: 200 }}>
          Far
        </button>
      </div>
    </main>
  );
}

const rows = Array.from({ length: 12 }, (_, i) => i + 1);
const wide = { width: 120, height: 30, marginBottom: 12, flex: "none" };

/** Boxes that hold more than they show, and what stands round them. */
function Boxes() {
  const area = useRef<HTMLDivElement>(null);
  useSpatialFocus(area);
  return (
    <div ref={area} style={{ width: 420, marginTop: 20 }}>
      <div style={{ display: "flex", gap: 20 }}>
        <button type="button">Before</button>
        {/* It takes the focus itself, as a ScrollArea does, and what it holds as well. */}
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls */}
        <section aria-label="List" tabIndex={0} style={{ height: 114, overflow: "auto" }}>
          {rows.map((row) => (
            <button key={row} type="button" style={{ ...wide, display: "block" }}>
              Row {row}
            </button>
          ))}
        </section>
      </div>
      <button type="button" style={{ display: "block", margin: "4px 0 0 80px" }}>
        Save
      </button>
      <div style={{ display: "flex", marginTop: 60 }}>
        <div style={{ display: "flex", gap: 20, width: 300, overflowX: "auto" }}>
          {rows.slice(0, 5).map((row) => (
            <button key={row} type="button" style={wide}>
              Film {row}
            </button>
          ))}
        </div>
        <button type="button" style={{ height: 30, marginInlineStart: 4 }}>
          Aside
        </button>
      </div>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls */}
      <section aria-label="Terms" tabIndex={0} style={{ height: 60, overflow: "auto" }}>
        <div style={{ height: 130 }}>Nothing in it takes the focus.</div>
      </section>
      <button type="button" style={{ display: "block", margin: "400px 0 0 80px" }}>
        Foot
      </button>
    </div>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Page />
    <Boxes />
  </StrictMode>,
);
