import { ScrollRow, ScrollRowItem, ScrollRowViewport } from "glowyx-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";

function Scene() {
  const [first, setFirst] = useState(1);
  const items = Array.from({ length: 13 - first }, (_, index) => first + index);
  return (
    <div style={{ padding: "0 24px" }}>
      <button type="button" onClick={() => setFirst(first - 2)}>
        Earlier ones
      </button>
      <ScrollRow label="Pictures" bleed={6} itemWidth={50} gap={4} data-testid="row">
        <ScrollRowViewport>
          {items.map((item) => (
            <ScrollRowItem key={item} data-testid={`item-${item}`}>
              <a
                href={`#${item}`}
                style={{
                  display: "block",
                  height: 100,
                  border: "1px solid",
                  boxSizing: "border-box",
                }}
              >
                {`Picture ${item}`}
              </a>
            </ScrollRowItem>
          ))}
        </ScrollRowViewport>
      </ScrollRow>
      <div style={{ height: 3000 }} />
    </div>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Scene />);
