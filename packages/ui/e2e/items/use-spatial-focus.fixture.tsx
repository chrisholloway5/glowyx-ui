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

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <Page />
  </StrictMode>,
);
