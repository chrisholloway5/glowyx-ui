import { Timeline } from "glowyx-ui";
import { createRoot } from "react-dom/client";

const items = ["Ordered", "Packed", "Sent", "Delivered"].map((title, index) => ({
  id: title,
  title,
  time: `${9 + index}:00`,
  description: index === 1 ? "By hand, in a box that was used before, with paper round it." : "",
}));

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <div>
      <Timeline items={items} data-testid="start" style={{ width: 300 }} />
      <Timeline items={items.slice(0, 1)} data-testid="one" />
      {(["dot", "icon"] as const).map((marker) =>
        (["sm", "md", "lg"] as const).map((size) => (
          <Timeline key={marker + size} items={items} data-testid="sizes" {...{ marker, size }} />
        )),
      )}
      <Timeline items={items} line="dashed" data-testid="dashed" />
      <Timeline items={items} line="none" data-testid="none" />
      <Timeline
        items={items.map((item, index) => (index === 0 ? { ...item, connector: "dashed" } : item))}
        data-testid="mixed"
      />
      <Timeline items={items} align="alternate" data-testid="wide" style={{ width: 700 }} />
      <Timeline items={items} align="alternate" data-testid="narrow" style={{ width: 280 }} />
      <div style={{ width: 280 }}>
        <Timeline items={items} orientation="horizontal" line="dashed" data-testid="across" />
      </div>
    </div>,
  );
